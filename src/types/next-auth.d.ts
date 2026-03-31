import "next-auth";

declare module "next-auth" {
  interface User {
    role: string;
    clientId?: string;
  }
  interface Session {
    user: {
      id: string;
      name: string;
      email: string;
      role: string;
      clientId?: string;
    };
  }
}

declare module "next-auth/jwt" {
  interface JWT {
    role: string;
    clientId?: string;
  }
}
