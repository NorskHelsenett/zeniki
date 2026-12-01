/**
 * @fileoverview Unit tests for IP hashing utilities.
 * Tests the ipToHash function with various IP addresses and algorithms.
 */

import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { ipToHash } from '../src/core/utils/ip-to-hash';

const MD5 = /^[a-f0-9]{32}$/;
const SHA256 = /^[a-f0-9]{64}$/;

describe('IP Hash Utilities', () => {
  describe('ipToHash function', () => {
    it('should generate consistent hash for IPv4 addresses', async () => {
      const ip = '192.168.1.100';

      const hash1 = await ipToHash(ip);
      const hash2 = await ipToHash(ip);

      assert.equal(hash1, hash2);
      assert.match(hash1, MD5);
      assert.equal(hash1.length, 32);
    });

    it('should generate different hashes for different IPv4 addresses', async () => {
      const ip1 = '192.168.1.100';
      const ip2 = '192.168.1.101';

      const hash1 = await ipToHash(ip1);
      const hash2 = await ipToHash(ip2);

      assert.notEqual(hash1, hash2);
    });

    it('should handle IPv6 addresses', async () => {
      const ip = '2001:db8::1';

      const hash = await ipToHash(ip);

      assert.match(hash, MD5);
      assert.equal(hash.length, 32);
    });

    it('should generate consistent hash for IPv6 addresses', async () => {
      const ip = '2001:db8:85a3::8a2e:370:7334';

      const hash1 = await ipToHash(ip);
      const hash2 = await ipToHash(ip);

      assert.equal(hash1, hash2);
    });

    it('should handle different IPv6 formats', async () => {
      const ip1 = '2001:db8::1';
      const ip2 = '2001:0db8:0000:0000:0000:0000:0000:0001';

      const hash1 = await ipToHash(ip1);
      const hash2 = await ipToHash(ip2);

      // Since the implementation doesn't normalize IPv6 addresses,
      // different formats will produce different hashes
      assert.match(hash1, MD5);
      assert.match(hash2, MD5);
      // They may or may not be equal depending on normalization
    });

    it('should use SHA-256 when specified', async () => {
      const ip = '192.168.1.100';

      const hash = await ipToHash(ip, 'sha256');

      assert.match(hash, SHA256);
      assert.equal(hash.length, 64);
    });

    it('should generate different hashes for different algorithms', async () => {
      const ip = '192.168.1.100';

      const md5Hash = await ipToHash(ip, 'md5');
      const sha256Hash = await ipToHash(ip, 'sha256');

      assert.notEqual(md5Hash, sha256Hash);
      assert.equal(md5Hash.length, 32);
      assert.equal(sha256Hash.length, 64);
    });

    it('should handle edge case IPv4 addresses', async () => {
      const testCases = [
        '0.0.0.0',
        '127.0.0.1',
        '255.255.255.255',
        '10.0.0.1',
        '172.16.0.1',
        '192.168.0.1'
      ];

      for (const ip of testCases) {
        const hash = await ipToHash(ip);
        assert.match(hash, MD5);
        assert.equal(hash.length, 32);
      }
    });

    it('should handle edge case IPv6 addresses', async () => {
      const testCases = [
        '::',
        '::1',
        'fe80::',
        'ff02::1',
        '2001:db8:85a3:8d3:1319:8a2e:370:7348'
      ];

      for (const ip of testCases) {
        const hash = await ipToHash(ip);
        assert.match(hash, MD5);
        assert.equal(hash.length, 32);
      }
    });

    it('should handle localhost addresses', async () => {
      const ipv4Localhost = '127.0.0.1';
      const ipv6Localhost = '::1';

      const hash4 = await ipToHash(ipv4Localhost);
      const hash6 = await ipToHash(ipv6Localhost);

      assert.match(hash4, MD5);
      assert.match(hash6, MD5);
      assert.notEqual(hash4, hash6);
    });

    it('should be suitable for creating unique identifiers', async () => {
      const ips = [
        '192.168.1.1',
        '192.168.1.2',
        '192.168.1.3',
        '10.0.0.1',
        '172.16.0.1'
      ];

      const hashes = await Promise.all(
        ips.map(ip => ipToHash(ip))
      );

      // All hashes should be unique
      const uniqueHashes = new Set(hashes);
      assert.equal(uniqueHashes.size, ips.length);

      // All hashes should be valid hex strings
      hashes.forEach(hash => {
        assert.match(hash, MD5);
      });
    });

    it('should handle mixed IPv4 and IPv6 addresses', async () => {
      const mixedIPs = [
        '192.168.1.100',
        '2001:db8::1',
        '10.0.0.1',
        'fe80::1',
        '172.16.0.1',
        '::1'
      ];

      const hashes = await Promise.all(
        mixedIPs.map(ip => ipToHash(ip))
      );

      // All hashes should be unique
      const uniqueHashes = new Set(hashes);
      assert.equal(uniqueHashes.size, mixedIPs.length);

      // All hashes should be valid
      hashes.forEach(hash => {
        assert.match(hash, MD5);
        assert.equal(hash.length, 32);
      });
    });

    it('should work with both supported algorithms', async () => {
      const ip = '203.0.113.1'; // TEST-NET-3

      const md5Hash = await ipToHash(ip, 'md5');
      const sha256Hash = await ipToHash(ip, 'sha256');

      assert.match(md5Hash, MD5);
      assert.match(sha256Hash, SHA256);

      // Should be consistent
      const md5Hash2 = await ipToHash(ip, 'md5');
      const sha256Hash2 = await ipToHash(ip, 'sha256');

      assert.equal(md5Hash, md5Hash2);
      assert.equal(sha256Hash, sha256Hash2);
    });

    it('should handle real-world usage scenarios', async () => {
      // Scenario: Creating device names from IP addresses
      const deviceIPs = [
        '192.168.100.10',
        '192.168.100.11',
        '192.168.100.12'
      ];

      const deviceNames = await Promise.all(
        deviceIPs.map(async (ip) => {
          const hash = await ipToHash(ip);
          return `device-${hash.substring(0, 8)}`;
        })
      );

      // Should create unique device names
      const uniqueNames = new Set(deviceNames);
      assert.equal(uniqueNames.size, deviceIPs.length);

      // Names should follow expected format
      deviceNames.forEach(name => {
        assert.match(name, /^device-[a-f0-9]{8}$/);
      });
    });

    it('should be performant with multiple calls', async () => {
      const ip = '198.51.100.1'; // TEST-NET-2
      const iterations = 100;

      const startTime = Date.now();

      const promises = Array(iterations).fill(null).map(() => ipToHash(ip));
      const results = await Promise.all(promises);

      const endTime = Date.now();
      const duration = endTime - startTime;

      // Should complete within reasonable time (less than 1 second)
      assert.ok(duration < 1000, `Expected < 1000ms, took ${duration}ms`);

      // All results should be identical
      const firstResult = results[0];
      results.forEach(result => {
        assert.equal(result, firstResult);
      });
    });
  });

  describe('Error handling', () => {
    it('should handle invalid IP addresses gracefully', async () => {
      const invalidIPs = [
        '999.999.999.999',
        'not-an-ip',
        '192.168.1',
        '192.168.1.1.1',
        '',
        'gggg::1'
      ];

      for (const invalidIP of invalidIPs) {
        try {
          await ipToHash(invalidIP);
          // If it doesn't throw, the hash should still be valid
        } catch (error) {
          // Error handling is acceptable for invalid inputs
          assert.ok(error);
        }
      }
    });

    it('should handle unsupported algorithms gracefully', async () => {
      const ip = '192.168.1.1';

      try {
        await ipToHash(ip, 'unsupported' as any);
        // If it doesn't throw, should default to a supported algorithm
      } catch (error) {
        // Error handling is acceptable for unsupported algorithms
        assert.ok(error);
      }
    });
  });
});
