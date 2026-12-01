/**
 * @fileoverview Unit tests for NetboxDriver prefix methods with mocked fetch API.
 * Tests CRUD operations for IP prefixes including retrieval, creation, pagination,
 * and automated prefix allocation with custom fields and choice sets.
 */

import assert from 'node:assert/strict';
import { afterEach, beforeEach, describe, it, mock } from 'node:test';
import { NetboxDriver } from '../src/core/tools/netbox/netbox-driver';
import { NetboxPrefix } from '../src/types/tools/netbox/ipam/netbox-prefix';
import { NetboxPaginated } from '../src/types/tools/netbox/shared/netbox-paginated';
import { NetboxAvailablePrefix } from '../src/types/tools/netbox/shared/netbox-available-prefix';
import {
  NHN_CommonNetboxExtraChoicesEnvironment,
  NHN_CommonNetboxExtraChoicesInfrastructure,
  NHN_CommonNetboxExtraChoicesPurpose,
} from '../src/types/common/common-nhn-types';
import { errorResponse, fetchCall, jsonResponse, mockFetch } from './helpers/mock-fetch';

describe('NetboxDriver - Prefix Methods', () => {
  let driver: NetboxDriver;

  beforeEach(() => {
    // Initialize NetboxDriver with test configuration
    driver = new NetboxDriver({
      baseURL: 'https://netbox.test.nhn.no/api',
      headers: {
        Authorization: 'Token test-token-12345',
        'Content-Type': 'application/json',
      },
    });
  });

  afterEach(() => {
    // Restore the real fetch after each test
    mock.restoreAll();
  });

  describe('getPrefix', () => {
    it('should retrieve a specific prefix by ID', async () => {
      const mockPrefix: NetboxPrefix = {
        id: 42,
        url: 'https://netbox.test.nhn.no/api/ipam/prefixes/42/',
        display: '192.168.100.0/24',
        family: { value: 4, label: 'IPv4' },
        prefix: '192.168.100.0/24',
        status: { value: 'active', label: 'Active' },
        site: { id: 1, name: 'Data Center Oslo', display: 'Data Center Oslo' },
        vrf: { id: 10, name: 'PROD_VRF', display: 'PROD_VRF' },
        tenant: { id: 5, name: 'NHN Operations', display: 'NHN Operations' },
        vlan: { id: 100, name: 'VLAN100', display: 'VLAN100' },
        role: { id: 2, name: 'Production', display: 'Production' },
        is_pool: false,
        mark_utilized: true,
        description: 'Production network for Oslo datacenter',
        comments: 'Primary production subnet',
        tags: [{ id: 1, name: 'production', display: 'production' }],
        custom_fields: {
          domain: 'example.com',
          environment: NHN_CommonNetboxExtraChoicesEnvironment.prod,
          infrastructure: NHN_CommonNetboxExtraChoicesInfrastructure.prod,
          purpose: NHN_CommonNetboxExtraChoicesPurpose.service,
        },
        created: '2025-01-01T00:00:00.000000Z',
        last_updated: '2025-01-15T12:30:00.000000Z',
        children: 2,
        _depth: 1,
      };

      const fetchMock = mockFetch(jsonResponse(mockPrefix));

      const result = await driver.prefixes.getPrefix(42);

      assert.equal(fetchMock.mock.callCount(), 1);
      const { url, init } = fetchCall(fetchMock);
      assert.equal(url, 'https://netbox.test.nhn.no/api/ipam/prefixes/42/');
      assert.equal(init.method, 'GET');
      assert.equal(init.headers?.Authorization, 'Token test-token-12345');
      assert.deepEqual(result, mockPrefix);
      assert.equal(result?.prefix, '192.168.100.0/24');
      assert.equal(result?.custom_fields?.domain, 'example.com');
      assert.equal(result?.custom_fields?.environment, 'prod');
    });

    it('should retrieve prefix with query parameters', async () => {
      const mockPrefix: NetboxPrefix = {
        id: 42,
        url: 'https://netbox.test.nhn.no/api/ipam/prefixes/42/',
        display: '192.168.100.0/24',
        prefix: '192.168.100.0/24',
        status: { value: 'active', label: 'Active' },
        is_pool: false,
      };

      const fetchMock = mockFetch(jsonResponse(mockPrefix));

      const params = { brief: true };
      const result = await driver.prefixes.getPrefix(42, params);

      assert.match(fetchCall(fetchMock).url, /brief=true/);
      assert.deepEqual(result, mockPrefix);
    });

    it('should throw HTTPError for non-existent prefix', async () => {
      mockFetch(errorResponse(404, 'Not Found', { detail: 'Not found.' }));

      await assert.rejects(driver.prefixes.getPrefix(9999), { message: /Not Found/ });
    });
  });

  describe('getPrefixes', () => {
    it('should retrieve paginated list of prefixes', async () => {
      const mockResponse: NetboxPaginated<NetboxPrefix> = {
        count: 2,
        results: [
          {
            id: 1,
            url: 'https://netbox.test.nhn.no/api/ipam/prefixes/1/',
            display: '10.0.0.0/8',
            prefix: '10.0.0.0/8',
            status: { value: 'container', label: 'Container' },
            is_pool: false,
            description: 'Private network space',
            custom_fields: {
              domain: 'test.local',
              environment: NHN_CommonNetboxExtraChoicesEnvironment.na,
              infrastructure: NHN_CommonNetboxExtraChoicesInfrastructure.na,
              purpose: NHN_CommonNetboxExtraChoicesPurpose.datacenter,
            },
          },
          {
            id: 2,
            url: 'https://netbox.test.nhn.no/api/ipam/prefixes/2/',
            display: '192.168.0.0/16',
            prefix: '192.168.0.0/16',
            status: { value: 'active', label: 'Active' },
            is_pool: true,
            description: 'Internal networks',
            custom_fields: {
              domain: 'test.example.com',
              environment: NHN_CommonNetboxExtraChoicesEnvironment.test,
              infrastructure: NHN_CommonNetboxExtraChoicesInfrastructure.test,
              purpose: NHN_CommonNetboxExtraChoicesPurpose.lab,
            },
          },
        ],
      };

      const fetchMock = mockFetch(jsonResponse(mockResponse));

      const result = await driver.prefixes.getPrefixes();

      assert.equal(fetchMock.mock.callCount(), 1);
      assert.equal(result?.count, 2);
      assert.equal(result?.results.length, 2);
      assert.equal(result?.results[0].prefix, '10.0.0.0/8');
      assert.equal(result?.results[1].custom_fields?.environment, 'test');
    });

    it('should filter prefixes with search parameters', async () => {
      const mockResponse: NetboxPaginated<NetboxPrefix> = {
        count: 1,
        results: [
          {
            id: 42,
            url: 'https://netbox.test.nhn.no/api/ipam/prefixes/42/',
            display: '192.168.100.0/24',
            prefix: '192.168.100.0/24',
            status: { value: 'active', label: 'Active' },
            is_pool: false,
            site: { id: 1, name: 'Data Center Oslo', display: 'Data Center Oslo' },
            custom_fields: {
              domain: 'prod.example.com',
              environment: NHN_CommonNetboxExtraChoicesEnvironment.prod,
              infrastructure: NHN_CommonNetboxExtraChoicesInfrastructure.prod,
              purpose: NHN_CommonNetboxExtraChoicesPurpose.service,
            },
          },
        ],
      };

      const fetchMock = mockFetch(jsonResponse(mockResponse));

      const params = {
        q: 'production',
        status: 'active',
        family: 4,
        limit: 25,
        ordering: 'prefix',
      };

      const result = await driver.prefixes.getPrefixes(params, false);

      const { url } = fetchCall(fetchMock);
      assert.match(url, /q=production/);
      assert.match(url, /status=active/);
      assert.equal(result?.count, 1);
      assert.equal(result?.results[0].custom_fields?.environment, 'prod');
    });

    it('should follow pagination when follow=true', async () => {
      const mockPage1: NetboxPaginated<NetboxPrefix> = {
        count: 3,
        next: 'https://netbox.test.nhn.no/api/ipam/prefixes/?limit=2&offset=2',
        results: [
          {
            id: 1,
            url: 'https://netbox.test.nhn.no/api/ipam/prefixes/1/',
            display: '10.0.0.0/24',
            prefix: '10.0.0.0/24',
            status: { value: 'active', label: 'Active' },
            is_pool: false,
            custom_fields: {
              domain: 'network1.local',
              environment: NHN_CommonNetboxExtraChoicesEnvironment.dev,
            },
          },
          {
            id: 2,
            url: 'https://netbox.test.nhn.no/api/ipam/prefixes/2/',
            display: '10.0.1.0/24',
            prefix: '10.0.1.0/24',
            status: { value: 'active', label: 'Active' },
            is_pool: false,
            custom_fields: {
              domain: 'qa.example.com',
              environment: NHN_CommonNetboxExtraChoicesEnvironment.qa,
            },
          },
        ],
      };

      const mockPage2: NetboxPaginated<NetboxPrefix> = {
        count: 3,
        results: [
          {
            id: 3,
            url: 'https://netbox.test.nhn.no/api/ipam/prefixes/3/',
            display: '10.0.2.0/24',
            prefix: '10.0.2.0/24',
            status: { value: 'active', label: 'Active' },
            is_pool: false,
            custom_fields: {
              domain: 'prod2.example.com',
              environment: NHN_CommonNetboxExtraChoicesEnvironment.prod,
            },
          },
        ],
      };

      const fetchMock = mockFetch(jsonResponse(mockPage1), jsonResponse(mockPage2));

      const result = await driver.prefixes.getPrefixes({ limit: 2 }, true);

      assert.equal(fetchMock.mock.callCount(), 2);
      assert.equal(result?.count, 3);
      assert.equal(result?.results.length, 3);
      assert.equal(result?.results[2].custom_fields?.environment, 'prod');
    });
  });

  describe('getNextAvailablePrefix', () => {
    it('should retrieve available prefix suggestions', async () => {
      const mockAvailablePrefixes: NetboxAvailablePrefix[] = [
        {
          family: 4,
          prefix: '192.168.100.0/25',
          vrf: undefined,
        },
        {
          family: 4,
          prefix: '192.168.100.128/25',
          vrf: undefined,
        },
      ];

      const fetchMock = mockFetch(jsonResponse(mockAvailablePrefixes));

      const result = await driver.prefixes.getNextAvailablePrefix(42);

      assert.equal(fetchMock.mock.callCount(), 1);
      assert.equal(
        fetchCall(fetchMock).url,
        'https://netbox.test.nhn.no/api/ipam/prefixes/42/available-prefixes/'
      );
      assert.equal(result?.length, 2);
      assert.equal(result?.[0].prefix, '192.168.100.0/25');
      assert.equal(result?.[1].prefix, '192.168.100.128/25');
    });

    it('should filter available prefixes by prefix length', async () => {
      const mockAvailablePrefixes: NetboxAvailablePrefix[] = [
        {
          family: 4,
          prefix: '192.168.100.0/24',
          vrf: undefined,
        },
      ];

      const fetchMock = mockFetch(jsonResponse(mockAvailablePrefixes));

      const params = { prefix_length: 24 };
      const result = await driver.prefixes.getNextAvailablePrefix(42, params);

      assert.match(fetchCall(fetchMock).url, /prefix_length=24/);
      assert.equal(result?.length, 1);
      assert.equal(result?.[0].prefix, '192.168.100.0/24');
    });

    it('should throw HTTPError when no available prefixes found', async () => {
      mockFetch(errorResponse(400, 'Bad Request', { detail: 'No available prefixes found.' }));

      await assert.rejects(driver.prefixes.getNextAvailablePrefix(42), { message: /Bad Request/ });
    });
  });

  describe('registerNextAvailablePrefix', () => {
    it('should create and allocate a new prefix from available space', async () => {
      const mockCreatedPrefix: NetboxPrefix[] = [
        {
          id: 100,
          url: 'https://netbox.test.nhn.no/api/ipam/prefixes/100/',
          display: '192.168.100.0/25',
          prefix: '192.168.100.0/25',
          status: { value: 'active', label: 'Active' },
          vlan: { id: 100, name: 'VLAN100', display: 'VLAN100' },
          description: 'Production network',
          is_pool: false,
          custom_fields: {
            domain: 'auto.example.com',
            environment: NHN_CommonNetboxExtraChoicesEnvironment.prod,
            infrastructure: NHN_CommonNetboxExtraChoicesInfrastructure.prod,
            purpose: NHN_CommonNetboxExtraChoicesPurpose.service,
          },
          created: '2025-01-20T10:00:00.000000Z',
          last_updated: '2025-01-20T10:00:00.000000Z',
        },
      ];

      const fetchMock = mockFetch(jsonResponse(mockCreatedPrefix, 201, 'Created'));

      const result = await driver.prefixes.registerNextAvailablePrefix(
        42,
        25,
        100,
        'Production network',
        { status: 'active', role: 5 },
        {
          domain: 'allocated.example.com',
          environment: NHN_CommonNetboxExtraChoicesEnvironment.prod,
          infrastructure: NHN_CommonNetboxExtraChoicesInfrastructure.prod,
          purpose: NHN_CommonNetboxExtraChoicesPurpose.service,
        }
      );

      const { url, init } = fetchCall(fetchMock);
      assert.equal(url, 'https://netbox.test.nhn.no/api/ipam/prefixes/42/available-prefixes/');
      assert.equal(init.method, 'POST');
      assert.equal(init.headers?.['Content-Type'], 'application/json');
      assert.match(String(init.body), /"prefix_length":25/);
      assert.equal(result?.length, 1);
      assert.equal(result?.[0].prefix, '192.168.100.0/25');
      const vlan = result?.[0].vlan;
      if (vlan && typeof vlan === 'object') {
        assert.equal(vlan.id, 100);
      }
      assert.equal(result?.[0].custom_fields?.environment, 'prod');
    });

    it('should create prefix with minimal parameters', async () => {
      const mockCreatedPrefix: NetboxPrefix[] = [
        {
          id: 101,
          url: 'https://netbox.test.nhn.no/api/ipam/prefixes/101/',
          display: '192.168.101.0/24',
          prefix: '192.168.101.0/24',
          status: { value: 'active', label: 'Active' },
          is_pool: false,
          created: '2025-01-20T10:15:00.000000Z',
          last_updated: '2025-01-20T10:15:00.000000Z',
        },
      ];

      const fetchMock = mockFetch(jsonResponse(mockCreatedPrefix, 201, 'Created'));

      const result = await driver.prefixes.registerNextAvailablePrefix(42, 24);

      const { url, init } = fetchCall(fetchMock);
      assert.match(url, /\/available-prefixes\//);
      assert.equal(init.method, 'POST');
      assert.match(String(init.body), /"prefix_length":24/);
      assert.equal(result?.[0].prefix, '192.168.101.0/24');
    });
  });

  describe('addPrefix', () => {
    it('should create a new prefix with full configuration', async () => {
      const newPrefix: NetboxPrefix = {
        prefix: '172.16.50.0/24',
        status: 'active',
        site: 1,
        vrf: 10,
        tenant: 5,
        vlan: 200,
        role: 3,
        is_pool: false,
        mark_utilized: true,
        description: 'Development subnet for Oslo',
        comments: 'Primary development network',
        tags: [{ id: 2, name: 'development', display: 'development' }],
        custom_fields: {
          domain: 'newprod.example.com',
          environment: NHN_CommonNetboxExtraChoicesEnvironment.dev,
          infrastructure: NHN_CommonNetboxExtraChoicesInfrastructure.test,
          purpose: NHN_CommonNetboxExtraChoicesPurpose.devops,
        },
      };

      const mockCreatedPrefix: NetboxPrefix = {
        id: 200,
        url: 'https://netbox.test.nhn.no/api/ipam/prefixes/200/',
        display: '172.16.50.0/24',
        family: { value: 4, label: 'IPv4' },
        ...newPrefix,
        created: '2025-01-20T11:00:00.000000Z',
        last_updated: '2025-01-20T11:00:00.000000Z',
      };

      const fetchMock = mockFetch(jsonResponse(mockCreatedPrefix, 201, 'Created'));

      const result = await driver.prefixes.addPrefix(newPrefix);

      const { url, init } = fetchCall(fetchMock);
      assert.equal(url, 'https://netbox.test.nhn.no/api/ipam/prefixes/');
      assert.equal(init.method, 'POST');
      assert.match(String(init.body), /"prefix":"172\.16\.50\.0\/24"/);
      assert.equal(result?.id, 200);
      assert.equal(result?.prefix, '172.16.50.0/24');
      assert.equal(result?.custom_fields?.domain, 'newprod.example.com');
      assert.equal(result?.custom_fields?.environment, 'dev');
    });

    it('should create an IPv6 prefix', async () => {
      const newPrefix: NetboxPrefix = {
        prefix: '2001:db8::/64',
        status: 'active',
        description: 'IPv6 management network',
        custom_fields: {
          domain: 'ipv6.example.com',
          environment: NHN_CommonNetboxExtraChoicesEnvironment.mgmt,
          infrastructure: NHN_CommonNetboxExtraChoicesInfrastructure.mgmt,
          purpose: NHN_CommonNetboxExtraChoicesPurpose.mgmt,
        },
      };

      const mockCreatedPrefix: NetboxPrefix = {
        id: 201,
        url: 'https://netbox.test.nhn.no/api/ipam/prefixes/201/',
        display: '2001:db8::/64',
        family: { value: 6, label: 'IPv6' },
        ...newPrefix,
        is_pool: false,
        created: '2025-01-20T11:30:00.000000Z',
        last_updated: '2025-01-20T11:30:00.000000Z',
      };

      mockFetch(jsonResponse(mockCreatedPrefix, 201, 'Created'));

      const result = await driver.prefixes.addPrefix(newPrefix);

      assert.equal(result?.prefix, '2001:db8::/64');
      assert.equal(result?.family?.value, 6);
      assert.equal(result?.custom_fields?.purpose, 'mgmt');
    });

    it('should update existing prefix when ID provided', async () => {
      const updatePrefix: NetboxPrefix = {
        prefix: '192.168.100.0/24',
        status: 'deprecated',
        description: 'Deprecated network - migrate to new range',
        custom_fields: {
          domain: 'updated.example.com',
          environment: NHN_CommonNetboxExtraChoicesEnvironment.prod,
          infrastructure: NHN_CommonNetboxExtraChoicesInfrastructure.prod,
          purpose: NHN_CommonNetboxExtraChoicesPurpose.archive,
        },
      };

      const mockUpdatedPrefix: NetboxPrefix = {
        id: 42,
        url: 'https://netbox.test.nhn.no/api/ipam/prefixes/42/',
        display: '192.168.100.0/24',
        family: { value: 4, label: 'IPv4' },
        ...updatePrefix,
        is_pool: false,
        created: '2025-01-01T00:00:00.000000Z',
        last_updated: '2025-01-20T12:00:00.000000Z',
      };

      const fetchMock = mockFetch(jsonResponse(mockUpdatedPrefix));

      const result = await driver.prefixes.updatePrefix(updatePrefix, 42);

      const { url, init } = fetchCall(fetchMock);
      assert.equal(url, 'https://netbox.test.nhn.no/api/ipam/prefixes/42/');
      assert.equal(init.method, 'PUT');
      assert.equal(result?.status, 'deprecated');
      assert.equal(result?.custom_fields?.purpose, 'archive');
    });

    it('should throw HTTPError on creation failure', async () => {
      const newPrefix: NetboxPrefix = {
        prefix: 'invalid-prefix',
        status: 'active',
      };

      mockFetch(
        errorResponse(400, 'Bad Request', { prefix: ['Enter a valid IPv4 or IPv6 prefix.'] })
      );

      await assert.rejects(driver.prefixes.addPrefix(newPrefix), { message: /Bad Request/ });
    });
  });
});
