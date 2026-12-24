import {createContext,useContext,useMemo,useState} from "react";
import {authApi,posApi} from "../api/client";
const Ctx=createContext(null);
const read=()=>{try{return JSON.parse(localStorage.getItem("qm_employee_user")||"null")}catch{return null}};
export function AuthProvider({children}){
 const [user,setUser]=useState(read);
 const [busy,setBusy]=useState(false);
 const login=async(email,password)=>{
  setBusy(true);
  try{
   const response=await authApi.login({email,password});
   const data=response.data||response;
   const access=data.accessToken||data.token;
   const refresh=data.refreshToken;
   const profile=data.employee||data.user||data;
   if(!access)throw new Error("Employee Auth response did not contain an access token.");
   const role=String(profile.role||"").toUpperCase();
   if(!["ADMIN","STORE_MANAGER","STORE_EMPLOYEE"].includes(role))throw new Error("This employee role is not authorized for the POS workspace.");
   const next={id:profile.employeeAccountId||profile.id||profile.accountId,email:profile.email||email,name:profile.name||profile.fullName||profile.employeeName||email,role,storeId:null,storeCode:null,storeName:null,designation:null,timezone:"Asia/Kolkata"};
   localStorage.setItem("qm_employee_access_token",access);
   if(refresh)localStorage.setItem("qm_employee_refresh_token",refresh);
   if(role!=="ADMIN"){
    try{
     const context=await posApi.context();
     if(!context?.storeId)throw new Error("POS context did not return an assigned store.");
     Object.assign(next,{storeId:context.storeId,storeCode:context.storeCode,storeName:context.storeName,designation:context.designation,timezone:context.timezone||"Asia/Kolkata"});
    }catch(error){
     ["qm_employee_access_token","qm_employee_refresh_token","qm_employee_user"].forEach(k=>localStorage.removeItem(k));
     const detail=error.response?.data?.message||error.message;
     throw new Error(`Employee login succeeded, but store assignment could not be verified: ${detail}`);
    }
   }
   localStorage.setItem("qm_employee_user",JSON.stringify(next));
   setUser(next);
   return next;
  }finally{setBusy(false)}
 };
 const logout=async()=>{
  const refreshToken=localStorage.getItem("qm_employee_refresh_token");
  try{if(refreshToken)await import("../api/client").then(({default:client})=>client.post(`${import.meta.env.VITE_EMPLOYEE_AUTH_BASE_PATH||"/employee-auth"}/logout`,{refreshToken}));}catch{/* Local logout must still complete. */}
  ["qm_employee_access_token","qm_employee_refresh_token","qm_employee_user"].forEach(k=>localStorage.removeItem(k));
  setUser(null);
 };
 const value=useMemo(()=>({user,busy,login,logout}),[user,busy]);
 return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
export const useAuth=()=>useContext(Ctx);
