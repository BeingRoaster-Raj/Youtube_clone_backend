// require("dotenv").config({path: './env'});  // ye line environment variables ko load karne ke liye hai


import dotenv from "dotenv"; 
import connectDB from "./db/index.js";
import { app } from "./app.js";


dotenv.config({
    path: './.env'
})
// console.log("MONGO URL =", process.env.MONGODB_URL);
const PORT = process.env.PORT || 8000

connectDB()
.then(() => {
    app.listen(PORT, () => {
        console.log(`Server is running on port: ${PORT}`);
    })
})
.catch((err) => {
    console.log("MongoDB connection failed!", err);
})
