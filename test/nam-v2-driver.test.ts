/**
 * @fileoverview Unit tests for NAM v2 Driver
 * Tests NAMv2Driver methods with mocked native fetch API
 * Covers CRUD operations for NetBox integrators and API endpoints
 */

import assert from 'node:assert/strict';
import { afterEach, beforeEach, describe, it, mock } from 'node:test';
import { NAMv2Driver } from '../src/core/tools/nhn/nam-v2/nam-v2-driver';
import { NAMNetboxIntegrator, NAMAPIEndpoint, HTTPError } from '../src/types';
import { NAMResponse } from '../src/types/tools/nhn/nam-v2/shared/nam-response';
import { NAMParams } from '../src/types/tools/nhn/nam-v2/shared/nam-params';
import { errorResponse, fetchCall, jsonResponse, mockFetch } from './helpers/mock-fetch';

describe('NAMv2Driver', () => {
  let driver: NAMv2Driver;
  const mockBaseURL = 'https://nam.test.com/api/v2';
  const mockToken = 'test-token-123';

  beforeEach(() => {
    // Initialize driver
    driver = new NAMv2Driver({
      baseURL: mockBaseURL,
      headers: {
        'Authorization': `Bearer ${mockToken}`,
        'Content-Type': 'application/json'
      }
    });
  });

  afterEach(() => {
    // Restore the real fetch after each test
    mock.restoreAll();
  });

  describe('NetBox Integrator Operations', () => {
    const mockIntegrator: NAMNetboxIntegrator = {
      _id: '674d7b2c8f1e4a1b2c3d4e5f',
      name: 'test-integrator',
      sync_priority: 'high',
      enabled: true,
      netbox_endpoint: '674d7b2c8f1e4a1b2c3d4e60',
      fortigate_endpoints: []
    };

    describe('getNetboxIntegrator', () => {
      it('should fetch a single integrator by ID', async () => {
        const fetchMock = mockFetch(jsonResponse(mockIntegrator));

        const result = await driver.netbox_integrators.getNetboxIntegrator('674d7b2c8f1e4a1b2c3d4e5f');

        const { url, init } = fetchCall(fetchMock);
        assert.equal(url, `${mockBaseURL}/vendors/netbox/netbox-integrators/674d7b2c8f1e4a1b2c3d4e5f/`);
        assert.equal(init.method, 'GET');
        assert.equal(init.headers?.Authorization, `Bearer ${mockToken}`);
        assert.deepEqual(result, mockIntegrator);
      });

      it('should include query parameters when provided', async () => {
        const fetchMock = mockFetch(jsonResponse(mockIntegrator));

        const params: NAMParams = { expand: 1, expand_fields: ['endpoints'] };
        await driver.netbox_integrators.getNetboxIntegrator('674d7b2c8f1e4a1b2c3d4e5f', params);

        assert.equal(
          fetchCall(fetchMock).url,
          `${mockBaseURL}/vendors/netbox/netbox-integrators/674d7b2c8f1e4a1b2c3d4e5f/?expand=1&expand_fields=endpoints`
        );
      });

      it('should throw HTTPError on failed request', async () => {
        mockFetch(errorResponse(404, 'Not Found'));

        await assert.rejects(
          driver.netbox_integrators.getNetboxIntegrator('invalid-id'),
          HTTPError
        );
      });
    });

    describe('getNetboxIntegrators', () => {
      it('should fetch paginated list of integrators', async () => {
        const mockPaginatedResponse: NAMResponse<NAMNetboxIntegrator> = {
          count: 2,
          results: [mockIntegrator, { ...mockIntegrator, _id: '674d7b2c8f1e4a1b2c3d4e61' }]
        };

        const fetchMock = mockFetch(jsonResponse(mockPaginatedResponse));

        const result = await driver.netbox_integrators.getNetboxIntegrators();

        const { url, init } = fetchCall(fetchMock);
        assert.equal(url, `${mockBaseURL}/vendors/netbox/netbox-integrators/`);
        assert.equal(init.method, 'GET');
        assert.deepEqual(result, mockPaginatedResponse);
        assert.equal(result?.results.length, 2);
      });

      it('should support filtering parameters', async () => {
        const fetchMock = mockFetch(jsonResponse({ count: 1, results: [mockIntegrator] }));

        const params: NAMParams = { q: 'high', pageSize: 50 };
        await driver.netbox_integrators.getNetboxIntegrators(params);

        assert.equal(
          fetchCall(fetchMock).url,
          `${mockBaseURL}/vendors/netbox/netbox-integrators/?q=high&pageSize=50`
        );
      });
    });

    describe('addNetboxIntegrator', () => {
      it('should create a new integrator', async () => {
        const newIntegrator: NAMNetboxIntegrator = {
          name: 'new-integrator',
          sync_priority: 'medium',
          enabled: true,
          netbox_endpoint: '674d7b2c8f1e4a1b2c3d4e60',
          fortigate_endpoints: []
        };

        const fetchMock = mockFetch(
          jsonResponse({ ...newIntegrator, _id: '674d7b2c8f1e4a1b2c3d4e62' }, 201, 'Created')
        );

        const result = await driver.netbox_integrators.addNetboxIntegrator(newIntegrator);

        const { url, init } = fetchCall(fetchMock);
        assert.equal(url, `${mockBaseURL}/vendors/netbox/netbox-integrators/`);
        assert.equal(init.method, 'POST');
        assert.equal(init.body, JSON.stringify(newIntegrator));
        assert.equal(result?._id, '674d7b2c8f1e4a1b2c3d4e62');
      });

      it('should throw HTTPError on validation failure', async () => {
        mockFetch(errorResponse(400, 'Bad Request'));

        await assert.rejects(
          driver.netbox_integrators.addNetboxIntegrator({} as NAMNetboxIntegrator),
          HTTPError
        );
      });
    });

    describe('patchNetboxIntegrator', () => {
      it('should partially update an integrator', async () => {
        const updates: Partial<NAMNetboxIntegrator> = { enabled: false, sync_priority: 'low' };
        const updatedIntegrator = { ...mockIntegrator, ...updates };

        const fetchMock = mockFetch(jsonResponse(updatedIntegrator));

        const result = await driver.netbox_integrators.patchNetboxIntegrator('674d7b2c8f1e4a1b2c3d4e5f', updates);

        const { url, init } = fetchCall(fetchMock);
        assert.equal(url, `${mockBaseURL}/vendors/netbox/netbox-integrators/674d7b2c8f1e4a1b2c3d4e5f/`);
        assert.equal(init.method, 'PATCH');
        assert.equal(init.body, JSON.stringify(updates));
        assert.equal(result?.enabled, false);
        assert.equal(result?.sync_priority, 'low');
      });
    });

    describe('updateNetboxIntegrator', () => {
      it('should fully replace an integrator', async () => {
        const replacement = {
          ...mockIntegrator,
          name: 'replaced-integrator'
        };

        const fetchMock = mockFetch(jsonResponse(replacement));

        const result = await driver.netbox_integrators.updateNetboxIntegrator('674d7b2c8f1e4a1b2c3d4e5f', replacement);

        const { url, init } = fetchCall(fetchMock);
        assert.equal(url, `${mockBaseURL}/vendors/netbox/netbox-integrators/674d7b2c8f1e4a1b2c3d4e5f/`);
        assert.equal(init.method, 'PUT');
        assert.equal(init.body, JSON.stringify(replacement));
        assert.equal(result?.name, 'replaced-integrator');
      });
    });

    describe('deleteNetboxIntegrator', () => {
      it('should delete an integrator', async () => {
        const fetchMock = mockFetch(jsonResponse(mockIntegrator));

        const result = await driver.netbox_integrators.deleteNetboxIntegrator('674d7b2c8f1e4a1b2c3d4e5f');

        const { url, init } = fetchCall(fetchMock);
        assert.equal(url, `${mockBaseURL}/vendors/netbox/netbox-integrators/674d7b2c8f1e4a1b2c3d4e5f/`);
        assert.equal(init.method, 'DELETE');
        assert.deepEqual(result, mockIntegrator);
      });

      it('should throw HTTPError when integrator not found', async () => {
        mockFetch(errorResponse(404, 'Not Found'));

        await assert.rejects(
          driver.netbox_integrators.deleteNetboxIntegrator('invalid-id'),
          HTTPError
        );
      });
    });
  });

  describe('API Endpoint Operations', () => {
    const mockEndpoint: NAMAPIEndpoint = {
      _id: '674d7b2c8f1e4a1b2c3d4e70',
      name: 'test-endpoint',
      vendor: 'fortinet',
      type: 'netbox',
      url: 'https://netbox.test.com',
      key: 'netbox-token',
      enabled: true
    };

    describe('getApiEndpoint', () => {
      it('should fetch a single endpoint by ID', async () => {
        const fetchMock = mockFetch(jsonResponse(mockEndpoint));

        const result = await driver.api_endpoints.getApiEndpoint('674d7b2c8f1e4a1b2c3d4e70');

        const { url, init } = fetchCall(fetchMock);
        assert.equal(url, `${mockBaseURL}/settings/api-endpoints/674d7b2c8f1e4a1b2c3d4e70/`);
        assert.equal(init.method, 'GET');
        assert.deepEqual(result, mockEndpoint);
      });
    });

    describe('getApiEndpoints', () => {
      it('should fetch paginated list of endpoints', async () => {
        const mockPaginatedResponse: NAMResponse<NAMAPIEndpoint> = {
          count: 1,
          results: [mockEndpoint]
        };

        const fetchMock = mockFetch(jsonResponse(mockPaginatedResponse));

        const params: NAMParams = { q: 'netbox' };
        const result = await driver.api_endpoints.getApiEndpoints(params);

        assert.equal(fetchCall(fetchMock).url, `${mockBaseURL}/settings/api-endpoints/?q=netbox`);
        assert.equal(result?.results.length, 1);
      });
    });

    describe('addApiEndpoint', () => {
      it('should create a new endpoint', async () => {
        const newEndpoint: NAMAPIEndpoint = {
          name: 'new-endpoint',
          vendor: 'fortinet',
          type: 'fortigate',
          url: 'https://fortigate.test.com',
          enabled: true
        };

        const fetchMock = mockFetch(
          jsonResponse({ ...newEndpoint, _id: '674d7b2c8f1e4a1b2c3d4e71' }, 201, 'Created')
        );

        const result = await driver.api_endpoints.addApiEndpoint(newEndpoint);

        const { url, init } = fetchCall(fetchMock);
        assert.equal(url, `${mockBaseURL}/settings/api-endpoints/`);
        assert.equal(init.method, 'POST');
        assert.equal(init.body, JSON.stringify(newEndpoint));
        assert.equal(result?._id, '674d7b2c8f1e4a1b2c3d4e71');
      });
    });

    describe('patchApiEndpoint', () => {
      it('should partially update an endpoint', async () => {
        const updates: Partial<NAMAPIEndpoint> = { enabled: false, key: 'new-token' };
        const updatedEndpoint = { ...mockEndpoint, ...updates };

        const fetchMock = mockFetch(jsonResponse(updatedEndpoint));

        const result = await driver.api_endpoints.patchApiEndpoint('674d7b2c8f1e4a1b2c3d4e70', updates);

        const { url, init } = fetchCall(fetchMock);
        assert.equal(url, `${mockBaseURL}/settings/api-endpoints/674d7b2c8f1e4a1b2c3d4e70/`);
        assert.equal(init.method, 'PATCH');
        assert.equal(init.body, JSON.stringify(updates));
        assert.equal(result?.enabled, false);
      });
    });

    describe('updateApiEndpoint', () => {
      it('should fully replace an endpoint', async () => {
        const replacement: NAMAPIEndpoint = {
          ...mockEndpoint,
          name: 'replaced-endpoint'
        };

        const fetchMock = mockFetch(jsonResponse(replacement));

        const result = await driver.api_endpoints.updateApiEndpoint('674d7b2c8f1e4a1b2c3d4e70', replacement);

        const { url, init } = fetchCall(fetchMock);
        assert.equal(url, `${mockBaseURL}/settings/api-endpoints/674d7b2c8f1e4a1b2c3d4e70/`);
        assert.equal(init.method, 'PUT');
        assert.equal(init.body, JSON.stringify(replacement));
        assert.equal(result?.name, 'replaced-endpoint');
      });
    });

    describe('deleteApiEndpoint', () => {
      it('should delete an endpoint', async () => {
        const fetchMock = mockFetch(jsonResponse(mockEndpoint));

        const result = await driver.api_endpoints.deleteApiEndpoint('674d7b2c8f1e4a1b2c3d4e70');

        const { url, init } = fetchCall(fetchMock);
        assert.equal(url, `${mockBaseURL}/settings/api-endpoints/674d7b2c8f1e4a1b2c3d4e70/`);
        assert.equal(init.method, 'DELETE');
        assert.deepEqual(result, mockEndpoint);
      });
    });
  });

  describe('Custom URL Operations', () => {
    describe('getByUrl', () => {
      it('should fetch data from custom relative URL', async () => {
        const customData = { id: 1, name: 'test' };
        const fetchMock = mockFetch(jsonResponse(customData));

        const result = await driver.getByUrl('/custom/endpoint');

        const { url, init } = fetchCall(fetchMock);
        assert.equal(url, `${mockBaseURL}/custom/endpoint`);
        assert.equal(init.method, 'GET');
        assert.deepEqual(result, customData);
      });

      it('should fetch data from absolute URL', async () => {
        const customData = { id: 2, name: 'absolute' };
        const fetchMock = mockFetch(jsonResponse(customData));

        const result = await driver.getByUrl('https://external.api.com/data');

        const { url, init } = fetchCall(fetchMock);
        assert.equal(url, 'https://external.api.com/data');
        assert.equal(init.method, 'GET');
        assert.deepEqual(result, customData);
      });

      it('should include query parameters', async () => {
        const fetchMock = mockFetch(jsonResponse({}));

        await driver.getByUrl('/custom/endpoint', { q: 'active', pageSize: 10 });

        assert.equal(fetchCall(fetchMock).url, `${mockBaseURL}/custom/endpoint?q=active&pageSize=10`);
      });
    });

    describe('getPaginatedByUrl', () => {
      it('should fetch paginated data without following', async () => {
        const paginatedData = {
          count: 5,
          next: '/api/next',
          previous: null,
          results: [{ id: 1 }, { id: 2 }]
        };
        const fetchMock = mockFetch(jsonResponse(paginatedData));

        const result = await driver.getPaginatedByUrl('/api/data', {}, false);

        assert.equal(fetchMock.mock.callCount(), 1);
        assert.deepEqual(result, paginatedData);
      });

      it('should follow pagination when enabled', async () => {
        const page1 = {
          count: 10,
          next: '/api/data?skip=5',
          results: [{ id: 1 }, { id: 2 }]
        };
        const page2 = {
          count: 10,
          next: null,
          results: [{ id: 3 }, { id: 4 }]
        };

        const fetchMock = mockFetch(jsonResponse(page1), jsonResponse(page2));

        const result = await driver.getPaginatedByUrl<{ count: number; results: { id: number }[] }>('/api/data', {}, true);

        assert.equal(fetchMock.mock.callCount(), 2);
        assert.deepEqual(result.results, [{ id: 1 }, { id: 2 }, { id: 3 }, { id: 4 }]);
        assert.equal(result.count, 4);
      });
    });
  });

  describe('Error Handling', () => {
    it('should throw HTTPError with status code', async () => {
      mockFetch(errorResponse(500, 'Internal Server Error'));

      await assert.rejects(
        driver.netbox_integrators.getNetboxIntegrator('test-id'),
        (error: unknown) => {
          assert.ok(error instanceof HTTPError);
          assert.equal(error.code, 500);
          assert.equal(error.message, '500 Internal Server Error');
          return true;
        }
      );
    });

    it('should throw HTTPError on unauthorized request', async () => {
      mockFetch(errorResponse(401, 'Unauthorized'));

      await assert.rejects(driver.api_endpoints.getApiEndpoints(), HTTPError);
    });
  });

  describe('Query Parameter Handling', () => {
    it('should handle URLSearchParams correctly', async () => {
      const params = new URLSearchParams({ q: 'active', pageSize: '50' });
      const fetchMock = mockFetch(jsonResponse({ count: 0, results: [] }));

      await driver.netbox_integrators.getNetboxIntegrators(params);

      assert.equal(
        fetchCall(fetchMock).url,
        `${mockBaseURL}/vendors/netbox/netbox-integrators/?q=active&pageSize=50`
      );
    });

    it('should handle empty parameters', async () => {
      const fetchMock = mockFetch(jsonResponse({ count: 0, results: [] }));

      await driver.netbox_integrators.getNetboxIntegrators({});

      assert.equal(fetchCall(fetchMock).url, `${mockBaseURL}/vendors/netbox/netbox-integrators/`);
    });
  });
});
