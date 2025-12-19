import { NextResponse } from "next/server";

/**
 * Mock Login API Route (For Development/Testing)
 * Replace this with actual backend integration
 */
export async function POST(request: Request) {
  try {
    const { email, password } = await request.json();

    // Mock credentials for testing
    const mockUsers = [
      {
        id: "1",
        email: "admin@wetruck.com",
        password: "admin123",
        name: "Admin User",
        role: "admin",
        phone: "+251911234567",
        employeeId: "EMP001",
      },
      {
        id: "2",
        email: "cs@wetruck.com",
        password: "cs1234",
        name: "CS Team Member",
        role: "cs_team",
        phone: "+251911234568",
        employeeId: "EMP002",
      },
    ];

    // Find user by email
    const user = mockUsers.find((u) => u.email === email);

    if (!user || user.password !== password) {
      return NextResponse.json(
        { detail: "Invalid email or password" },
        { status: 401 }
      );
    }

    // Remove password from response
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const { password: _, ...userWithoutPassword } = user;

    // Generate mock JWT token (in production, use proper JWT library)
    const token = `mock-jwt-token-${user.id}-${Date.now()}`;

    return NextResponse.json({
      user: userWithoutPassword,
      token,
    });
  } catch {
    return NextResponse.json(
      { detail: "Internal server error" },
      { status: 500 }
    );
  }
}

