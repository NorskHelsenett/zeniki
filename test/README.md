# Zeniki Test Suite

Comprehensive unit tests for the @norskhelsenett/zeniki network automation package using the native Node.js test runner (`node:test` + `node:assert`, Node.js 24+).

## Test Setup

Tests run on `node --test`. [`tsx`](https://tsx.is) is registered as a loader only to transpile TypeScript (the source uses `enum`s and extensionless imports, which Node's built-in type stripping does not support). Environment setup lives in `test/setup.ts`, and shared fetch mocks live in `test/helpers/mock-fetch.ts`.

Since `tsx` does not type-check, `npm test` first runs `tsc -p tsconfig.test.json` over `src` and `test`.

```bash
# Type-check and run all tests
npm test

# Run tests only (skip type-check)
npm run test:unit

# Run a specific test file
node --import tsx --import ./test/setup.ts --test test/netbox-driver.test.ts

# Run tests matching a name
npm run test:unit -- --test-name-pattern="getPrefix"

# Watch mode
npm run test:watch

# Run with coverage
npm run test:coverage
```

## Test Files

### `netbox-driver.test.ts`

Tests NetBox API driver prefix methods with mocked native fetch API.

**Coverage:**

- `getPrefix` - Single prefix retrieval with query parameters
- `getPrefixes` - Paginated lists with filtering and pagination following
- `getNextAvailablePrefix` - Available subnet suggestions
- `registerNextAvailablePrefix` - Automated prefix allocation
- `addPrefix` - Create IPv4/IPv6 prefixes
- `updatePrefix` - Update existing prefixes with PUT

**Features:**

- Native fetch API mocking with `mock.method(globalThis, 'fetch')`
- NHN custom field enums (domain, environment, infrastructure, purpose)
- HTTPError exception handling
- Type-safe NetboxParams and NetboxPrefix usage

**Tests:** 15

### `nam-v2-driver.test.ts`

Tests NAM v2 API driver for NetBox integrators and API endpoints with mocked fetch.

**Coverage:**

- NetBox Integrator CRUD (get, list, add, patch, update, delete)
- API Endpoint CRUD operations
- Custom URL operations with pagination
- Query parameter handling (NAMParams, URLSearchParams)
- Error handling with HTTPError

**Features:**

- MongoDB ObjectId support (\_id fields)
- NAMResponse pagination structure (count, results)
- NAMAPIEndpoint validation (vendor, type, url, key)
- Absolute and relative URL handling

**Tests:** 26

### `query-builder.test.ts`

Tests query string builder utilities with object and URLSearchParams inputs.

**Coverage:**

- `queryBuilder` - Async query string builder
- `queryBuilderSync` - Synchronous query string builder
- Object input handling
- URLSearchParams input handling
- Special character encoding
- NetBox-style filter parameters

**Features:**

- URL encoding (spaces, special chars, CIDR notation)
- Complex filter support (description**icontains, created**gte)
- Empty/null/undefined input handling
- Multi-value parameter support
- Identical output validation between async/sync versions

**Tests:** 32

### `ip-hash.test.ts`

Tests IP address hashing utilities for device naming and unique identifiers.

**Coverage:**

- IPv4 and IPv6 hash generation
- MD5 and SHA-256 algorithm support
- Hash consistency and uniqueness
- Edge case IP addresses (localhost, broadcast, private ranges)
- Performance validation

**Features:**

- Cryptographic hashing with md5/sha256
- Consistent output for same input
- Different hashes for different IPs
- Real-world device naming scenarios
- Error handling for invalid inputs

**Tests:** 17

## Mock Configuration

Driver tests mock `globalThis.fetch` with `node:test` mocks via `test/helpers/mock-fetch.ts`. Responses are real `Response` objects, and each mocked response is used once, in order. Any extra, unexpected `fetch` call throws.

```typescript
import { afterEach, mock } from "node:test";
import {
  errorResponse,
  fetchCall,
  jsonResponse,
  mockFetch,
} from "./helpers/mock-fetch";

afterEach(() => mock.restoreAll());

const fetchMock = mockFetch(jsonResponse(page1), jsonResponse(page2));
// ...call the driver...
assert.equal(fetchMock.mock.callCount(), 2);

const { url, init } = fetchCall(fetchMock); // first call
assert.equal(init.method, "GET");
```

## Custom Field Types

Tests use NHN organizational enums for NetBox custom fields:

- **Environment:** `NHN_CommonNetboxExtraChoicesEnvironment` (dev, qa, test, prod, mgmt, lab)
- **Infrastructure:** `NHN_CommonNetboxExtraChoicesInfrastructure` (bck, cert, mgmt, prod, test)
- **Purpose:** `NHN_CommonNetboxExtraChoicesPurpose` (service, devops, mgmt, archive, etc.)

## Test Patterns

### Error Handling

Tests expect `HTTPError` throws rather than undefined returns:

```typescript
mockFetch(errorResponse(404, "Not Found"));
await assert.rejects(driver.prefixes.getPrefix(9999), { message: /Not Found/ });
await assert.rejects(
  driver.netbox_integrators.getNetboxIntegrator("x"),
  HTTPError,
);
```

### Type Safety

All tests use strict TypeScript types with proper interfaces:

```typescript
const params: NetboxParams = { q: "search", limit: 25 };
const mockPrefix: NetboxPrefix = { prefix: "192.168.1.0/24", status: "active" };
```

### Mocked Responses

Use `jsonResponse(body, status?, statusText?)` and `errorResponse(status, statusText, body?)` to build real `Response` objects. Real responses keep prototype getters such as `ok` and `status`, so they catch bugs that hand-rolled plain-object mocks hide.

## Running Tests

Tests are configured to:

- Run each test file in its own process with `node --test`
- Use a 10-second timeout per test (`--test-timeout=10000`)
- Restore mocks after each test (`mock.restoreAll()`)
- Transpile TypeScript with `tsx` and type-check with `tsc -p tsconfig.test.json`
- Report coverage with `--experimental-test-coverage` (`npm run test:coverage`)

## Total Coverage

**90 tests passing** across 4 test files covering core utilities, API drivers, and network automation functions.
