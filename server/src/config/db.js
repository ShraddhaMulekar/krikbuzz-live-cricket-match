
import mongoose from "mongoose";
import dns from "node:dns";

export const mongoDb = async () => {
    try {
        dns.setServers(["8.8.8.8", "8.8.4.4"]);

        await mongoose.connect(process.env.MONGODB_URI);

        console.log("Connected to MongoDB");
    } catch (error) {
        console.log("Error connecting to MongoDB:", error);
    }
};
