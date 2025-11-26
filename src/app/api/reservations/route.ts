import { type NextRequest, NextResponse } from "next/server"

export async function GET(request: NextRequest) {
  try {
    const apiUrl = process.env.NEXT_PUBLIC_API_URL
    const { searchParams } = new URL(request.url)
    
    const date = searchParams.get('date')
    const time = searchParams.get('time')
    
    const authHeader = request.headers.get("authorization")

    const headers: Record<string, string> = {
      "Content-Type": "application/json",
      Accept: "application/json",
    }

    if (authHeader) {
      headers["Authorization"] = authHeader
    }

    // Handle occupied tables request
    if (date && time) {
      console.log("=== GET Occupied Tables ===")
      console.log("Date:", date, "Time:", time)
      
      const response = await fetch(
        `${apiUrl}/api/reservations/occupied?date=${encodeURIComponent(date)}&time=${encodeURIComponent(time)}`,
        {
          method: "GET",
          headers,
          cache: 'no-store',
        }
      )

      console.log("Laravel Response Status:", response.status)

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}))
        console.error("Laravel Error:", errorData)
        return NextResponse.json(
          { 
            success: false,
            error: "Failed to fetch occupied tables",
            occupied_tables: [] 
          }, 
          { status: response.status }
        )
      }

      const data = await response.json()
      console.log("✅ Occupied tables response:", data)
      
      return NextResponse.json(data, {
        headers: {
          'Cache-Control': 'no-store, no-cache, must-revalidate',
        }
      })
    }

    // Handle regular reservations list request
    console.log("=== GET Reservations List ===")
    console.log("Auth Header:", authHeader ? "Present" : "Missing")

    const response = await fetch(`${apiUrl}/api/reservations`, {
      method: "GET",
      headers,
      cache: 'no-store',
    })

    console.log("Laravel Response Status:", response.status)

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}))
      console.error("Laravel Error:", errorData)
      
      // If unauthorized, return empty array instead of throwing error
      if (response.status === 401 || response.status === 403) {
        console.log("⚠️ Unauthorized - returning empty reservations")
        return NextResponse.json({
          success: true,
          data: [],
          message: "Unauthorized - please log in"
        })
      }
      
      throw new Error(`Failed to fetch reservations: ${response.status}`)
    }

    const data = await response.json()
    
    // Log response structure
    console.log("✅ Reservations fetched:", {
      count: data.data?.length || 0,
      hasWalkins: data.data?.some((r: any) => r.is_walkin) || false
    })
    
    return NextResponse.json(data)
  } catch (error) {
    console.error("❌ Reservations GET API Error:", error)
    return NextResponse.json(
      { 
        success: true,
        data: [],
        error: "Failed to fetch reservations",
        message: error instanceof Error ? error.message : "Unknown error"
      }, 
      { status: 200 } // Return 200 with empty data instead of 500
    )
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const apiUrl = process.env.NEXT_PUBLIC_API_URL
    const authHeader = request.headers.get("authorization")

    console.log("=== POST Reservation to Laravel ===")
    console.log("Auth Header:", authHeader ? "Present" : "Missing")
    console.log("Reservation Data:", {
      ...body,
      is_walkin: body.is_walkin || false
    })

    const headers: Record<string, string> = {
      "Content-Type": "application/json",
      Accept: "application/json",
    }

    if (authHeader) {
      headers["Authorization"] = authHeader
      console.log("✅ Authorization header forwarded to Laravel")
    } else {
      console.warn("⚠️ No authorization header")
    }

    // Ensure is_walkin is included in the request
    const requestBody = {
      ...body,
      is_walkin: body.is_walkin !== undefined ? body.is_walkin : true,
    }

    console.log("Sending to:", `${apiUrl}/api/reservations`)
    console.log("Request body:", requestBody)

    const response = await fetch(`${apiUrl}/api/reservations`, {
      method: "POST",
      headers,
      body: JSON.stringify(requestBody),
    })

    console.log("Laravel Response Status:", response.status)

    const responseText = await response.text()
    console.log("Laravel Response:", responseText)

    let data
    try {
      data = JSON.parse(responseText)
    } catch (e) {
      console.error("❌ Failed to parse response as JSON:", responseText)
      throw new Error("Invalid response from server")
    }

    if (!response.ok) {
      console.error("❌ Laravel Error Response:", data)
      
      // Return the error with proper structure
      return NextResponse.json({
        success: false,
        error: data.error || data.message || "Failed to create reservation",
        message: data.message || "An error occurred",
        details: data
      }, { status: response.status })
    }

    console.log("✅ Reservation created successfully:", {
      id: data.data?.id,
      is_walkin: data.data?.is_walkin
    })

    return NextResponse.json(data, { status: 201 })
  } catch (error) {
    console.error("❌ Reservation POST API Error:", error)
    return NextResponse.json(
      {
        success: false,
        error: "Failed to create reservation",
        message: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 }
    )
  }
}
