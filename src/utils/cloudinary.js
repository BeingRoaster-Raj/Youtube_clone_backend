import { v2 as cloudinary } from 'cloudinary';
import fs from 'fs'  // file system module -> to read, write and delete files

// Configuration
cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET
});

// Upload a file to Cloudinary and return its details (url, public_id, duration...)
const uploadOnCloudinary = async (localFilePath) => {
    if(!localFilePath) return null

    try{
        // the connection to Cloudinary can drop, so try up to 3 times
        for(let attempt = 1; attempt <= 3; attempt++){
            try{
                const response = await cloudinary.uploader.upload(localFilePath, {
                    resource_type: "auto"
                })
                console.log("File uploaded successfully", response.secure_url)
                return response
            }catch(error){
                const reason = error?.error || error
                console.log(`Cloudinary upload failed (try ${attempt} of 3)`, reason)

                // 400-type errors mean the file is wrong, so trying again won't help
                const code = reason?.http_code
                if(code >= 400 && code < 499) return null
            }
        }
        return null   // all 3 tries failed
    }finally{
        // always remove the file from public/temp
        if(fs.existsSync(localFilePath)) fs.unlinkSync(localFilePath)
    }
}

// Delete a file from Cloudinary
const deleteFromCloudinary = async (public_id, resourceType = "image") => {
    try{
        if(!public_id) return null

        const response = await cloudinary.uploader.destroy(public_id, {
            resource_type: resourceType
        })
        console.log("File deleted from Cloudinary")
        return response
    }catch(error){
        console.log("Error while deleting file from Cloudinary", error)
        return null
    }
}

export { uploadOnCloudinary, deleteFromCloudinary };