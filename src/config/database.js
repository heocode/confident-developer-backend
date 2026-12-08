import mongoose from "mongoose";

function hasRequiredDatabaseName(connectionString, databaseName) {
    return new RegExp(`/${databaseName}(?:\\?|$)`).test(connectionString);
}

export async function connectToDatabase(connectionString, databaseName) {
    if (!connectionString) {
        throw new Error("MONGODB_URI is required");
    }

    if (!databaseName) {
        throw new Error("Database name is required");
    }

    if (!hasRequiredDatabaseName(connectionString, databaseName)) {
        throw new Error(`MONGODB_URI must use the ${databaseName} database`);
    }

    await mongoose.connect(connectionString, {
        serverSelectionTimeoutMS: 10_000,
    });

    console.log(`Connected to MongoDB database: ${mongoose.connection.name}`);
}
