/* eslint-disable @typescript-eslint/no-explicit-any */

export const db = {
  authenticate: async (email: string, password: string) => {
    try {
      const res = await fetch("/api/auth/login/vendor", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
        credentials: "include",
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || "Vendor login failed");
      }

      return data;
    } catch (error: any) {
      return {
        success: false,
        error: error.message || "Server error during vendor login",
      };
    }
  },

  registerVendor: async (formData: any) => {
    try {
      const res = await fetch("/api/auth/register/vendor", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formData),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || "Vendor registration failed");
      }

      return data; // { success: true, message: "Registration successful" }
    } catch (error: any) {
      throw new Error(error.message);
    }
  },

  // REQUEST TO JOIN ESTATE
  requestToJoinEstate: async (vendorId: string, estateId: string) => {
    const res = await fetch("/api/vendor/join-estate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ vendorId, estateId }),
      credentials: "include",
    });

    if (!res.ok) {
      const err = await res.json();
      throw new Error(err.error || "Failed to send join request");
    }

    return await res.json();
  },

  forgotPassword: async (email: string, role: string) => {
    try {
      const response = await fetch("/api/forgot-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, role }),
      });
      return await response.json();
    } catch (error) {
      console.error("Forgot Password Service Error:", error);
      return { success: false, message: "Network error" };
    }
  },
};
