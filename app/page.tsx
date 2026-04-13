import React from 'react'
import Auth  from './LandingPageComponents/Auth'
import MobileAuth from './LandingPageComponents/MobileAuth'
import { headers } from "next/headers";
import { isMobile } from "./utils/ismobile";

const page = async () => {
    const headersList = await headers();
    const userAgent = headersList.get("user-agent") || "";
    const mobileCheck = isMobile(userAgent);

  return (
    mobileCheck ? <MobileAuth /> : <Auth />
  )
}

export default page