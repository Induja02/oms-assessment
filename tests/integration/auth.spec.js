const { test, expect } = require('@playwright/test');
const { AuthService } = require('../../src/services/AuthService');
const { VALID_USERS, INVALID_USERS } = require('../../src/utils/testData');
const { assertStatusCode, assertSuccess, assertError, assertLoginResponseStructure } = require('../../src/utils/assertions');

const BASE_URL = 'http://localhost:3001';

test.describe('Integration: Authentication API', () => {
    let authService;

    test.beforeEach(async ({ request }) => {
        authService = new AuthService(request, BASE_URL);
    });

    test.describe('Successful Login', () => {
        test('Admin login with valid credentials', async () => {
            const { response, body } = await authService.login(
                VALID_USERS.admin.email,
                VALID_USERS.admin.password
            );
            assertStatusCode(response, 200);
            assertSuccess(body);
            assertLoginResponseStructure(body);
            expect(body.user.email).toBe(VALID_USERS.admin.email);
            expect(body.expiresIn).toBe(3600);
        });

        test('User login with valid credentials', async () => {
            const { response, body } = await authService.login(
                VALID_USERS.user.email,
                VALID_USERS.user.password
            );
            assertStatusCode(response, 200);
            assertSuccess(body);
            expect(body.user.email).toBe(VALID_USERS.user.email);
        });

        test('Token is stored after successful login', async () => {
            expect(authService.isAuthenticated()).toBe(false);
            await authService.login(VALID_USERS.admin.email, VALID_USERS.admin.password);
            expect(authService.isAuthenticated()).toBe(true);
        });
    });

    test.describe('Failed Login', () => {
        test('Invalid password returns 401', async () => {
            const { response, body } = await authService.login(
                INVALID_USERS.wrongPassword.email,
                INVALID_USERS.wrongPassword.password
            );
            assertStatusCode(response, 401);
            assertError(body, 'Authentication Failed');
            expect(authService.isAuthenticated()).toBe(false);
        });

        test('Non-existent email returns 401', async () => {
            const { response, body } = await authService.login(
                INVALID_USERS.wrongEmail.email,
                INVALID_USERS.wrongEmail.password
            );
            assertStatusCode(response, 401);
            assertError(body, 'Authentication Failed');
        });

        test('Empty email returns 400', async () => {
            const { response, body } = await authService.login(
                INVALID_USERS.emptyEmail.email,
                INVALID_USERS.emptyEmail.password
            );
            assertStatusCode(response, 400);
            assertError(body, 'Validation Error');
        });

        test('Empty password returns 400', async () => {
            const { response, body } = await authService.login(
                INVALID_USERS.emptyPassword.email,
                INVALID_USERS.emptyPassword.password
            );
            assertStatusCode(response, 400);
            assertError(body, 'Validation Error');
        });

        test('SQL injection attempt is handled safely', async () => {
            const { response, body } = await authService.login(
                INVALID_USERS.sqlInjection.email,
                INVALID_USERS.sqlInjection.password
            );
            // Should not return 200 or any user data
            expect(response.status()).not.toBe(200);
            expect(body.token).toBeUndefined();
        });
    });

    test.describe('Token-based Access', () => {
        test('Request without token returns 401', async ({ request }) => {
            const response = await request.get(`${BASE_URL}/api/products`);
            expect(response.status()).toBe(401);
        });

        test('Request with invalid token returns 401', async ({ request }) => {
            const response = await request.get(`${BASE_URL}/api/products`, {
                headers: { 'Authorization': 'Bearer invalid_token_123' }
            });
            expect(response.status()).toBe(401);
        });

        test('Logout invalidates token', async ({ request }) => {
            // Login first
            await authService.login(VALID_USERS.admin.email, VALID_USERS.admin.password);
            const headers = authService.getAuthHeaders();

            // Verify token works
            const validResponse = await request.get(`${BASE_URL}/api/products`, { headers });
            expect(validResponse.status()).toBe(200);

            // Logout
            await authService.logout();

            // Verify token no longer works
            const invalidResponse = await request.get(`${BASE_URL}/api/products`, { headers });
            expect(invalidResponse.status()).toBe(401);
        });
    });
});
