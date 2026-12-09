export function createTestEnvironment(overrides = {}) {
    return {
        MONGODB_DATABASE_NAME: "test",
        ...overrides,
    };
}
