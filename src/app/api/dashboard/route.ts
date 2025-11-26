import { NextRequest, NextResponse } from "next/server"

const LARAVEL_API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000"

async function fetchDashboardAnalytics(reservationPeriod: string = 'daily') {
  const url = `${LARAVEL_API_BASE}/api/dashboard/analytics?reservationPeriod=${reservationPeriod}`
  
  console.log(`[Dashboard API] Fetching from: ${url}`)
  
  const response = await fetch(url, {
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
    },
    cache: 'no-store', // Disable caching for fresh data
  })

  if (!response.ok) {
    const errorText = await response.text()
    console.error(`Laravel Dashboard API error (${response.status}):`, errorText)
    throw new Error(`Dashboard API error: ${response.status} - ${errorText}`)
  }

  return response.json()
}

export async function GET(request: NextRequest) {
  try {
    // Get reservationPeriod from query parameters
    const searchParams = request.nextUrl.searchParams
    const reservationPeriod = searchParams.get('reservationPeriod') || 'daily'

    console.log("[Dashboard API] Fetching analytics from Laravel DashboardController...")
    console.log("[Dashboard API] Reservation Period:", reservationPeriod)

    const analyticsResponse = await fetchDashboardAnalytics(reservationPeriod)

    if (analyticsResponse.success) {
      console.log("[Dashboard API] Successfully fetched analytics data")
      console.log("[Dashboard API] Total Reservations:", analyticsResponse.data.totalReservations)
      console.log("[Dashboard API] Walk-ins:", analyticsResponse.data.reservationData?.totalWalkIns)
      console.log("[Dashboard API] Online:", analyticsResponse.data.reservationData?.totalOnline)
      console.log("[Dashboard API] Trends count:", analyticsResponse.data.reservationData?.trends?.length)
      
      return NextResponse.json({
        success: true,
        data: {
          ...analyticsResponse.data,
          // Ensure all data is present
          reservationData: analyticsResponse.data.reservationData || {
            totalWalkIns: 0,
            totalOnline: 0,
            walkInPercentage: 0,
            onlinePercentage: 0,
            trends: []
          }
        },
      })
    } else {
      throw new Error("Laravel API returned success: false")
    }
  } catch (error) {
    console.error("[Dashboard API] Error:", error)

    return NextResponse.json(
      {
        success: false,
        error: "Failed to fetch analytics data from Laravel",
        message: error instanceof Error ? error.message : "Unknown error",
        data: {
          keyMetrics: {
            totalRevenue: 0,
            totalOrders: 0,
            averageOrderValue: 0,
            totalCustomers: 0,
            growthRate: 0,
          },
          revenueData: [],
          orderStatusData: [],
          paymentMethodData: [],
          popularProducts: [],
          categoryData: [],
          totalReservations: 0,
          reservationData: {
            totalWalkIns: 0,
            totalOnline: 0,
            walkInPercentage: 0,
            onlinePercentage: 0,
            trends: []
          }
        },
      },
      { status: 500 },
    )
  }
}
