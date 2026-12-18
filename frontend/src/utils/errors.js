
export function errorMessage(err){
const data= err.response?.data;

if(data?.errors) return Object.values(data.errors).join(", ");
return data?.message || "Something went wrong";
}