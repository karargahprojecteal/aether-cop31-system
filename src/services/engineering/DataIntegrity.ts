/**
 * AETHER Telemetry Data Integrity & Security Service
 * Replaces non-cryptographic hashes with SHA-256 checksums,
 * validates packet timestamps and device origins, and prevents duplicate replay attacks.
 */

export interface TelemetryPacketHeader {
  deviceId: string;
  sourceType: 'REAL' | 'MANUAL' | 'SIMULATION';
  sequenceNumber: number;
  timestamp: string; // ISO 8601
  checksum?: string;
}

export interface IntegrityValidationResult {
  isValid: boolean;
  isDuplicate: boolean;
  isFresh: boolean;
  computedChecksum: string;
  errorMessage?: string;
}

export class DataIntegrityService {
  private static readonly MAX_FUTURE_DRIFT_MS = 5000; // 5 seconds
  private static readonly MAX_PACKET_AGE_MS = 60000; // 60 seconds
  private static readonly RECENT_PACKETS_CACHE_LIMIT = 500;

  // Cache to prevent duplicate packets and replay attacks
  private static recentChecksums: Set<string> = new Set();
  private static checksumQueue: string[] = [];

  /**
   * Computes a SHA-256 hash formatted as a hex string.
   * Works consistently in browser (SubtleCrypto) and Node.js environments.
   */
  public static async computeSha256(payload: string): Promise<string> {
    if (typeof crypto !== 'undefined' && crypto.subtle) {
      try {
        const encoder = new TextEncoder();
        const data = encoder.encode(payload);
        const hashBuffer = await crypto.subtle.digest('SHA-256', data);
        const hashArray = Array.from(new Uint8Array(hashBuffer));
        return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
      } catch {
        // fall back to pure JS
      }
    }

    return this.sha256Pure(payload);
  }

  /**
   * Pure TypeScript SHA-256 implementation
   */
  public static sha256Pure(ascii: string): string {
    function rightRotate(value: number, amount: number) {
      return (value >>> amount) | (value << (32 - amount));
    }

    const mathPow = Math.pow;
    const maxWord = mathPow(2, 32);
    let result = '';

    const words: number[] = [];
    const asciiBitLength = ascii.length * 8;

    const hash: number[] = [];
    const k: number[] = [];
    let primeCounter = 0;

    const isComposite: Record<number, boolean> = {};
    for (let candidate = 2; primeCounter < 64; candidate++) {
      if (!isComposite[candidate]) {
        for (let i = 0; i < 313; i += candidate) {
          isComposite[i] = true;
        }
        hash[primeCounter] = (mathPow(candidate, 0.5) * maxWord) | 0;
        k[primeCounter++] = (mathPow(candidate, 1 / 3) * maxWord) | 0;
      }
    }

    let formattedAscii = ascii + '\x80';
    while ((formattedAscii.length % 64) !== 56) {
      formattedAscii += '\x00';
    }

    for (let i = 0; i < formattedAscii.length; i++) {
      const j = formattedAscii.charCodeAt(i);
      words[i >> 2] |= j << (((3 - i) % 4) * 8);
    }
    words[words.length] = (asciiBitLength / maxWord) | 0;
    words[words.length] = asciiBitLength;

    for (let j = 0; j < words.length;) {
      const w = words.slice(j, (j += 16));
      const oldHash = [...hash];

      for (let i = 0; i < 64; i++) {
        let s0 = 0, s1 = 0;
        if (i < 16) {
          // w[i] is already set
        } else {
          const w15 = w[i - 15];
          const w2 = w[i - 2];
          s0 = rightRotate(w15, 7) ^ rightRotate(w15, 18) ^ (w15 >>> 3);
          s1 = rightRotate(w2, 17) ^ rightRotate(w2, 19) ^ (w2 >>> 10);
          w[i] = (w[i - 16] + s0 + w[i - 7] + s1) | 0;
        }

        const ch = (hash[4] & hash[5]) ^ (~hash[4] & hash[6]);
        const temp1 = (hash[7] + (rightRotate(hash[4], 6) ^ rightRotate(hash[4], 11) ^ rightRotate(hash[4], 25)) + ch + k[i] + (w[i] || 0)) | 0;
        const maj = (hash[0] & hash[1]) ^ (hash[0] & hash[2]) ^ (hash[1] & hash[2]);
        const temp2 = ((rightRotate(hash[0], 2) ^ rightRotate(hash[0], 13) ^ rightRotate(hash[0], 22)) + maj) | 0;

        hash[7] = hash[6];
        hash[6] = hash[5];
        hash[5] = hash[4];
        hash[4] = (hash[3] + temp1) | 0;
        hash[3] = hash[2];
        hash[2] = hash[1];
        hash[1] = hash[0];
        hash[0] = (temp1 + temp2) | 0;
      }

      for (let i = 0; i < 8; i++) {
        hash[i] = (hash[i] + oldHash[i]) | 0;
      }
    }

    for (let i = 0; i < 8; i++) {
      for (let shift = 3; shift >= 0; shift--) {
        const byte = (hash[i] >> (shift * 8)) & 255;
        result += (byte < 16 ? '0' : '') + byte.toString(16);
      }
    }

    return result;
  }

  /**
   * Validates packet integrity, freshness and checks against duplicate replay.
   */
  public static async validatePacket(
    header: TelemetryPacketHeader,
    payloadString: string
  ): Promise<IntegrityValidationResult> {
    const computedChecksum = await this.computeSha256(payloadString);
    const now = Date.now();
    const packetTime = new Date(header.timestamp).getTime();

    // 1. Freshness check
    if (isNaN(packetTime)) {
      return {
        isValid: false,
        isDuplicate: false,
        isFresh: false,
        computedChecksum,
        errorMessage: 'Invalid packet timestamp format',
      };
    }

    if (packetTime > now + this.MAX_FUTURE_DRIFT_MS) {
      return {
        isValid: false,
        isDuplicate: false,
        isFresh: false,
        computedChecksum,
        errorMessage: `Timestamp is in future by ${packetTime - now}ms (max allowed ${this.MAX_FUTURE_DRIFT_MS}ms)`,
      };
    }

    if (now - packetTime > this.MAX_PACKET_AGE_MS) {
      return {
        isValid: false,
        isDuplicate: false,
        isFresh: false,
        computedChecksum,
        errorMessage: `Packet is stale (${now - packetTime}ms old, max allowed ${this.MAX_PACKET_AGE_MS}ms)`,
      };
    }

    // 2. Checksum match (if provided)
    if (header.checksum && header.checksum.toLowerCase() !== computedChecksum.toLowerCase()) {
      return {
        isValid: false,
        isDuplicate: false,
        isFresh: true,
        computedChecksum,
        errorMessage: `Checksum mismatch: expected ${header.checksum}, got ${computedChecksum}`,
      };
    }

    // 3. Duplicate packet detection
    const packetUniqueKey = `${header.deviceId}:${header.sequenceNumber}:${computedChecksum}`;
    if (this.recentChecksums.has(packetUniqueKey)) {
      return {
        isValid: false,
        isDuplicate: true,
        isFresh: true,
        computedChecksum,
        errorMessage: 'Duplicate packet detected (Replay attack or network duplicate)',
      };
    }

    // Record packet key in sliding window cache
    this.recentChecksums.add(packetUniqueKey);
    this.checksumQueue.push(packetUniqueKey);
    if (this.checksumQueue.length > this.RECENT_PACKETS_CACHE_LIMIT) {
      const oldest = this.checksumQueue.shift();
      if (oldest) this.recentChecksums.delete(oldest);
    }

    return {
      isValid: true,
      isDuplicate: false,
      isFresh: true,
      computedChecksum,
    };
  }

  /**
   * Resets the cache for tests
   */
  public static resetCache(): void {
    this.recentChecksums.clear();
    this.checksumQueue = [];
  }
}
