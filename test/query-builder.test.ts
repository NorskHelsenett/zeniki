/**
 * @fileoverview Unit tests for query-builder utilities
 * Tests both queryBuilder (async) and queryBuilderSync (sync) functions
 * with various input types including objects and URLSearchParams
 */

import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { queryBuilder, queryBuilderSync } from '../src/core/utils/query-builder';

describe('queryBuilder (async)', () => {
  describe('with object input', () => {
    it('should build query string from simple object', async () => {
      const params = {
        limit: '50',
        offset: '0',
        search: 'example'
      };
      const result = await queryBuilder(params);
      assert.equal(result, '?limit=50&offset=0&search=example');
    });

    it('should handle numeric values', async () => {
      const params = {
        page: '1',
        size: '25'
      };
      const result = await queryBuilder(params);
      assert.equal(result, '?page=1&size=25');
    });

    it('should encode special characters', async () => {
      const params = {
        search: 'example with spaces',
        description: 'DMZ & firewall'
      };
      const result = await queryBuilder(params);
      assert.ok(result.includes('search=example+with+spaces'), `got ${result}`);
      assert.ok(result.includes('description=DMZ+%26+firewall'), `got ${result}`);
    });

    it('should handle empty object', async () => {
      const params = {};
      const result = await queryBuilder(params);
      assert.equal(result, '');
    });

    it('should handle NetBox-style filters', async () => {
      const params = {
        status: 'active',
        family: '4',
        site_id: '1'
      };
      const result = await queryBuilder(params);
      assert.equal(result, '?status=active&family=4&site_id=1');
    });

    it('should handle complex NetBox filters', async () => {
      const params = {
        description__icontains: 'network',
        created__gte: '2025-01-01'
      };
      const result = await queryBuilder(params);
      assert.ok(result.includes('description__icontains=network'), `got ${result}`);
      assert.ok(result.includes('created__gte=2025-01-01'), `got ${result}`);
    });

    it('should handle URL-encoded values', async () => {
      const params = {
        within_include: '10.0.0.0/8'
      };
      const result = await queryBuilder(params);
      assert.equal(result, '?within_include=10.0.0.0%2F8');
    });
  });

  describe('with URLSearchParams input', () => {
    it('should build query string from URLSearchParams', async () => {
      const urlParams = new URLSearchParams({
        page: '1',
        limit: '100'
      });
      const result = await queryBuilder(urlParams);
      assert.equal(result, '?page=1&limit=100');
    });

    it('should handle empty URLSearchParams', async () => {
      const urlParams = new URLSearchParams();
      const result = await queryBuilder(urlParams);
      assert.equal(result, '');
    });

    it('should handle URLSearchParams with special characters', async () => {
      const urlParams = new URLSearchParams({
        search: 'test value',
        filter: 'a&b'
      });
      const result = await queryBuilder(urlParams);
      assert.ok(result.includes('search=test+value'), `got ${result}`);
      assert.ok(result.includes('filter=a%26b'), `got ${result}`);
    });

    it('should handle URLSearchParams with multiple values', async () => {
      const urlParams = new URLSearchParams();
      urlParams.append('tag', 'network');
      urlParams.append('tag', 'production');
      const result = await queryBuilder(urlParams);
      assert.ok(result.includes('tag=network'), `got ${result}`);
      assert.ok(result.includes('tag=production'), `got ${result}`);
    });
  });

  describe('edge cases', () => {
    it('should handle null input', async () => {
      const result = await queryBuilder(null as any);
      assert.equal(result, '');
    });

    it('should handle undefined input', async () => {
      const result = await queryBuilder(undefined as any);
      assert.equal(result, '');
    });

    it('should handle single parameter', async () => {
      const params = { id: '123' };
      const result = await queryBuilder(params);
      assert.equal(result, '?id=123');
    });
  });
});

describe('queryBuilderSync (sync)', () => {
  describe('with object input', () => {
    it('should build query string from simple object', () => {
      const params = {
        limit: '50',
        offset: '0',
        search: 'example'
      };
      const result = queryBuilderSync(params);
      assert.equal(result, '?limit=50&offset=0&search=example');
    });

    it('should handle numeric values', () => {
      const params = {
        page: '1',
        size: '25'
      };
      const result = queryBuilderSync(params);
      assert.equal(result, '?page=1&size=25');
    });

    it('should encode special characters', () => {
      const params = {
        search: 'example with spaces',
        description: 'DMZ & firewall'
      };
      const result = queryBuilderSync(params);
      assert.ok(result.includes('search=example+with+spaces'), `got ${result}`);
      assert.ok(result.includes('description=DMZ+%26+firewall'), `got ${result}`);
    });

    it('should handle empty object', () => {
      const params = {};
      const result = queryBuilderSync(params);
      assert.equal(result, '');
    });

    it('should handle NetBox-style filters', () => {
      const params = {
        status: 'active',
        family: '4',
        site_id: '1'
      };
      const result = queryBuilderSync(params);
      assert.equal(result, '?status=active&family=4&site_id=1');
    });

    it('should handle complex NetBox filters', () => {
      const params = {
        description__icontains: 'network',
        created__gte: '2025-01-01'
      };
      const result = queryBuilderSync(params);
      assert.ok(result.includes('description__icontains=network'), `got ${result}`);
      assert.ok(result.includes('created__gte=2025-01-01'), `got ${result}`);
    });

    it('should handle URL-encoded values', () => {
      const params = {
        within_include: '10.0.0.0/8'
      };
      const result = queryBuilderSync(params);
      assert.equal(result, '?within_include=10.0.0.0%2F8');
    });
  });

  describe('with URLSearchParams input', () => {
    it('should build query string from URLSearchParams', () => {
      const urlParams = new URLSearchParams({
        page: '1',
        limit: '100'
      });
      const result = queryBuilderSync(urlParams);
      assert.equal(result, '?page=1&limit=100');
    });

    it('should handle empty URLSearchParams', () => {
      const urlParams = new URLSearchParams();
      const result = queryBuilderSync(urlParams);
      assert.equal(result, '');
    });

    it('should handle URLSearchParams with special characters', () => {
      const urlParams = new URLSearchParams({
        search: 'test value',
        filter: 'a&b'
      });
      const result = queryBuilderSync(urlParams);
      assert.ok(result.includes('search=test+value'), `got ${result}`);
      assert.ok(result.includes('filter=a%26b'), `got ${result}`);
    });

    it('should handle URLSearchParams with multiple values', () => {
      const urlParams = new URLSearchParams();
      urlParams.append('tag', 'network');
      urlParams.append('tag', 'production');
      const result = queryBuilderSync(urlParams);
      assert.ok(result.includes('tag=network'), `got ${result}`);
      assert.ok(result.includes('tag=production'), `got ${result}`);
    });

    it('should handle URLSearchParams with vlan_id', () => {
      const urlParams = new URLSearchParams({ vlan_id: '100' });
      const result = queryBuilderSync(urlParams);
      assert.equal(result, '?vlan_id=100');
    });
  });

  describe('edge cases', () => {
    it('should handle null input', () => {
      const result = queryBuilderSync(null as any);
      assert.equal(result, '');
    });

    it('should handle undefined input', () => {
      const result = queryBuilderSync(undefined as any);
      assert.equal(result, '');
    });

    it('should handle single parameter', () => {
      const params = { id: '123' };
      const result = queryBuilderSync(params);
      assert.equal(result, '?id=123');
    });
  });
});

describe('queryBuilder vs queryBuilderSync', () => {
  it('should produce identical results for the same input object', async () => {
    const params = {
      status: 'active',
      limit: '50',
      offset: '0'
    };
    const asyncResult = await queryBuilder(params);
    const syncResult = queryBuilderSync(params);
    assert.equal(asyncResult, syncResult);
  });

  it('should produce identical results for the same URLSearchParams', async () => {
    const urlParams = new URLSearchParams({
      page: '1',
      size: '25'
    });
    const asyncResult = await queryBuilder(urlParams);
    const syncResult = queryBuilderSync(urlParams);
    assert.equal(asyncResult, syncResult);
  });

  it('should both handle empty inputs identically', async () => {
    const asyncResult = await queryBuilder({});
    const syncResult = queryBuilderSync({});
    assert.equal(asyncResult, syncResult);
    assert.equal(asyncResult, '');
  });
});
