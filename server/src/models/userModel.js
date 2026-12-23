import mongoose from "mongoose"

const UserSchema = new mongoose.Schema({
    name:{
        type: String,
        required: true,
        minlength: 3,
    },
    email:{
        type: String,
        required: true,
        unique: true,
        lowercase: true,
    },
    password:{
        type: String,
        required: true,
        minlength: 6,
    },
    role:{
        type: String,
        enum: ["fan", "admin"],
        default: "fan"
    },
})

export const UserModel = mongoose.model("User", UserSchema)