let IS_PROD = true;

const server = IS_PROD ?
    "https://nexmeet-f9e3.onrender.com" :
    "http://localhost:9000";


export default server;