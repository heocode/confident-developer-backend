import assert from "node:assert/strict";
import { beforeEach, describe, it } from "node:test";

import { getPort, loadEnvironment } from "../../src/config/environment.js";
import { createTestEnvironment } from "../helpers/environment.js";
import { token } from "morgan";

describe("environment configuration", () => {
    const testSecret = "1x0000000000000000000000000000000AA";
    let testEnvironment;
    const invalidOrigins = ["*", "https://example.com/path"];
    const invalidCases = [
        { input: undefined, expectedError: "/expected string/" },
        { input: "", expectedError: "/database name is required/" },
        { input: "   ", expectedError: "/database name is required/" },
    ];
    const validCases = [
        { input: "portfolio", expected: "portfolio" },
        { input: "assignment4", expected: "assignment4" },
        { input: "  portfolio ", expected: "portfolio" },
        { input: "test_database-1", expected: "test_database-1" },
    ];

    beforeEach(() => {
        testEnvironment = createTestEnvironment();
    });

    it("provides safe development defaults", () => {
        const environment = loadEnvironment(testEnvironment);

        assert.deepEqual(environment, {
            nodeEnv: "development",
            port: 3000,
            mongodbUri: undefined,
            clientOrigins: ["http://localhost:5173"],
            trustProxy: false,
            enableCourseworkApi: false,
            databaseName: "test",
            cloudinary: null,
            github: null,
            turnstile: null,
            email: null,
            resendWebhookSecret: null,
        });
    });

    it("normalizes explicit production settings", () => {
        testEnvironment.NODE_ENV = "production";
        testEnvironment.PORT = "8080";
        testEnvironment.MONGODB_URI = "mongodb+srv://example.invalid/test";
        testEnvironment.CLIENT_ORIGINS =
            "https://portfolio.example, https://admin.example,https://portfolio.example";
        testEnvironment.TRUST_PROXY = "1";
        testEnvironment.ENABLE_COURSEWORK_API = "true";

        const environment = loadEnvironment(testEnvironment);

        assert.equal(environment.nodeEnv, "production");
        assert.equal(environment.port, 8080);
        assert.deepEqual(environment.clientOrigins, [
            "https://portfolio.example",
            "https://admin.example",
        ]);
        assert.equal(
            environment.mongodbUri,
            "mongodb+srv://example.invalid/test",
        );
        assert.equal(environment.databaseName, "test");
        assert.equal(environment.trustProxy, 1);
        assert.equal(environment.enableCourseworkApi, true);
    });

    it("accepts the legacy singular client-origin setting", () => {
        testEnvironment.CLIENT_ORIGIN = "http://localhost:4173";

        const environment = loadEnvironment(testEnvironment);

        assert.deepEqual(environment.clientOrigins, ["http://localhost:4173"]);
    });

    it("loads complete Cloudinary configuration", () => {
        testEnvironment.CLOUDINARY_CLOUD_NAME = "portfolio-cloud";
        testEnvironment.CLOUDINARY_API_KEY = "public-key";
        testEnvironment.CLOUDINARY_API_SECRET = "private-secret";

        const environment = loadEnvironment(testEnvironment);

        assert.deepEqual(environment.cloudinary, {
            cloudName: "portfolio-cloud",
            apiKey: "public-key",
            apiSecret: "private-secret",
        });
    });

    it("rejects incomplete Cloudinary configuration", () => {
        testEnvironment.CLOUDINARY_CLOUD_NAME = "portfolio-cloud";

        assert.throws(
            () => loadEnvironment(testEnvironment),
            /must be configured together/,
        );
    });

    it("rejects invalid Cloudinary cloud name", () => {
        testEnvironment.CLOUDINARY_CLOUD_NAME = "invalid cloud";
        testEnvironment.CLOUDINARY_API_KEY = "key";
        testEnvironment.CLOUDINARY_API_SECRET = "secret";

        assert.throws(
            () => loadEnvironment(testEnvironment),
            /invalid characters/,
        );
    });

    it("loads GitHub credentials and normalizes username", () => {
        testEnvironment.GITHUB_USERNAME = "Heoposit";
        testEnvironment.GITHUB_TOKEN = "read-only-token";

        const environment = loadEnvironment(testEnvironment);

        assert.deepEqual(environment.github, {
            username: "heoposit",
            token: "read-only-token",
        });
    });

    it("accepts GitHub username without token", () => {
        testEnvironment.GITHUB_USERNAME = "Heoposit";

        const environment = loadEnvironment(testEnvironment);

        assert.deepEqual(environment.github, {
            username: "heoposit",
            token: undefined,
        });
    });

    it("rejects GitHub token without username", () => {
        testEnvironment.GITHUB_TOKEN = "token-without-owner";

        assert.throws(
            () => loadEnvironment(testEnvironment),
            /GITHUB_USERNAME/,
        );
    });

    it("rejects invalid GitHub username", () => {
        testEnvironment.GITHUB_USERNAME = "-invalid-";

        assert.throws(
            () => loadEnvironment(testEnvironment),
            /GITHUB_USERNAME is invalid/,
        );
    });

    it("accepts Turnstile test credentials and derives hostnames", () => {
        testEnvironment.CLIENT_ORIGINS =
            "http://localhost:5173,https://preview.example";
        testEnvironment.TURNSTILE_SECRET_KEY = testSecret;

        const environment = loadEnvironment(testEnvironment);

        assert.deepEqual(environment.turnstile, {
            secretKey: testSecret,
            testMode: true,
            expectedHostnames: ["localhost", "preview.example"],
        });
    });

    it("loads production Turnstile configuration", () => {
        testEnvironment.NODE_ENV = "production";
        testEnvironment.CLIENT_ORIGINS = "https://portfolio.example";
        testEnvironment.TURNSTILE_SECRET_KEY = "production-secret";

        const environment = loadEnvironment(testEnvironment);

        assert.deepEqual(environment.turnstile, {
            secretKey: "production-secret",
            testMode: false,
            expectedHostnames: ["portfolio.example"],
        });
    });

    it("rejects Turnstile test credentials in production", () => {
        testEnvironment.NODE_ENV = "production";
        testEnvironment.CLIENT_ORIGINS = "https://portfolio.example";
        testEnvironment.TURNSTILE_SECRET_KEY = testSecret;

        assert.throws(
            () => loadEnvironment(testEnvironment),
            /test credentials cannot be used in production/,
        );
    });

    it("loads complete email configuration and normalizes email addresses", () => {
        testEnvironment.RESEND_API_KEY = "resend-secret";
        testEnvironment.RESEND_FROM_EMAIL = "CONTACT@EXAMPLE.COM";
        testEnvironment.CONTACT_NOTIFICATION_TO_EMAIL = "OWNER@EXAMPLE.COM";

        const environment = loadEnvironment(testEnvironment);

        assert.deepEqual(environment.email, {
            apiKey: "resend-secret",
            fromEmail: "contact@example.com",
            notificationToEmail: "owner@example.com",
        });
    });

    it("rejects incomplete email configuration", () => {
        testEnvironment.RESEND_API_KEY = "resend-secret";

        assert.throws(
            () => loadEnvironment(testEnvironment),
            /configured together/,
        );
    });

    it("rejects invalid Resend sender email address", () => {
        testEnvironment.RESEND_API_KEY = "resend-secret";
        testEnvironment.RESEND_FROM_EMAIL = "not-an-email";
        testEnvironment.CONTACT_NOTIFICATION_TO_EMAIL = "owner@example.com";

        assert.throws(
            () => loadEnvironment(testEnvironment),
            /RESEND_FROM_EMAIL must be a valid email address/,
        );
    });

    it("rejects invalid contact notification email address", () => {
        testEnvironment.RESEND_API_KEY = "resend-secret";
        testEnvironment.RESEND_FROM_EMAIL = "contact@example.com";
        testEnvironment.CONTACT_NOTIFICATION_TO_EMAIL = "not-en-email";

        assert.throws(
            () => loadEnvironment(testEnvironment),
            /CONTACT_NOTIFICATION_TO_EMAIL must be a valid email address/,
        );
    });

    it("loads valid Resend webhook secret", () => {
        testEnvironment.RESEND_WEBHOOK_SECRET = "whsec_1234567890abcdefghijkl";

        const environment = loadEnvironment(testEnvironment);

        assert.equal(
            environment.resendWebhookSecret,
            "whsec_1234567890abcdefghijkl",
        );
    });

    it("rejects invalid Resend webhook secret", () => {
        testEnvironment.RESEND_WEBHOOK_SECRET = "invalid";

        assert.throws(
            () => loadEnvironment(testEnvironment),
            /RESEND_WEBHOOK_SECRET is invalid/,
        );
    });

    it("rejects missing client origins in production", () => {
        testEnvironment.NODE_ENV = "production";

        assert.throws(
            () => loadEnvironment(testEnvironment),
            /CLIENT_ORIGINS is required/,
        );
    });

    for (const origin of invalidOrigins) {
        it(`rejects invalid client origin: ${origin}`, () => {
            testEnvironment.CLIENT_ORIGINS = origin;

            assert.throws(
                () => loadEnvironment(testEnvironment),
                /invalid origin/,
            );
        });
    }

    it("rejects invalid trust proxy value", () => {
        testEnvironment.TRUST_PROXY = "true";

        assert.throws(
            () => loadEnvironment(testEnvironment),
            /positive integer hop count/,
        );
    });

    it("rejects invalid coursework API flag", () => {
        testEnvironment.ENABLE_COURSEWORK_API = "yes";

        assert.throws(
            () => loadEnvironment(testEnvironment),
            /either true or false/,
        );
    });

    for (const { input, expected } of validCases) {
        it(`accepts and normalizes database name: ${JSON.stringify(input)}`, () => {
            testEnvironment.MONGODB_DATABASE_NAME = input;

            const environment = loadEnvironment(testEnvironment);

            assert.equal(environment.databaseName, expected);
        });
    }

    for (const { input, expectedError } of invalidCases) {
        it(`rejects invalid database name: ${JSON.stringify(input)}`, () => {
            testEnvironment.MONGODB_DATABASE_NAME = input;
            assert.throws(
                () => loadEnvironment(testEnvironment),
                expectedError,
            );
        });
    }

    it("rejects invalid ports", () => {
        assert.throws(() => getPort("0"), /between 1 and 65535/);
        assert.throws(() => getPort("not-a-port"), /between 1 and 65535/);
    });
});
