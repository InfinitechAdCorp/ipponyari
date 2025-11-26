// app/api/orders/[id]/route.ts - Complete with all methods

import { type NextRequest, NextResponse } from "next/server"

const LARAVEL_API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000"

// GET method - Fetch single order
export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const authToken = request.headers.get("Authorization")

    if (!authToken) {
      return NextResponse.json({ success: false, message: "Authorization token required" }, { status: 401 })
    }

    const { id } = await params

    const response = await fetch(`${LARAVEL_API_BASE}/api/orders/${id}`, {
      method: "GET",
      headers: {
        Authorization: authToken,
        "Content-Type": "application/json",
        Accept: "application/json",
        "X-Admin-Request": "true",
      },
    })

    const data = await response.json()

    if (!response.ok) {
      return NextResponse.json(
        { success: false, message: data.message || "Failed to fetch order" },
        { status: response.status },
      )
    }

    return NextResponse.json(data, { status: 200 })
  } catch (error) {
    console.error("[v0] Error fetching order:", error)
    return NextResponse.json({ success: false, message: "Internal server error" }, { status: 500 })
  }
}

// PATCH method - Update order with email notification
export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const authToken = request.headers.get("Authorization")
    if (!authToken) {
      console.error("[v0] PATCH /api/orders/[id]: No authorization token provided")
      return NextResponse.json({ success: false, message: "Authorization token required" }, { status: 401 })
    }

    const { id } = await params
    console.log(`[v0] PATCH /api/orders/${id}: Starting request processing`)

    let body
    try {
      body = await request.json()
    } catch (parseError) {
      console.error("[v0] PATCH /api/orders/[id]: Failed to parse request body:", parseError)
      return NextResponse.json({ success: false, message: "Invalid JSON in request body" }, { status: 400 })
    }

    console.log(`[v0] PATCH /api/orders/${id}: Request body:`, body)

    if (!body.order_status) {
      console.error("[v0] PATCH /api/orders/[id]: order_status field is missing")
      return NextResponse.json({ success: false, message: "order_status is required" }, { status: 400 })
    }

    const validStatuses = ["pending", "confirmed", "preparing", "ready", "delivered", "cancelled", "out_for_delivery"]
    if (!validStatuses.includes(body.order_status)) {
      console.error(`[v0] PATCH /api/orders/${id}: Invalid status value: ${body.order_status}`)
      return NextResponse.json({ success: false, message: "Invalid status value" }, { status: 400 })
    }

    const laravelUrl = `${LARAVEL_API_BASE}/api/orders/${id}`

    const requestHeaders = {
      Authorization: authToken,
      "Content-Type": "application/json",
      Accept: "application/json",
      "X-Admin-Request": "true",
    }
    const requestPayload = { order_status: body.order_status }

    console.log(`[v0] PATCH /api/orders/${id}: Sending to Laravel...`)

    let response
    try {
      const controller = new AbortController()
      const timeoutId = setTimeout(() => controller.abort(), 30000)

      response = await fetch(laravelUrl, {
        method: "PATCH",
        headers: requestHeaders,
        body: JSON.stringify(requestPayload),
        signal: controller.signal,
      })

      clearTimeout(timeoutId)
      console.log(`[v0] PATCH /api/orders/${id}: Laravel response received`)
    } catch (error) {
      const err = error as Error
      console.error(`[v0] PATCH /api/orders/${id}: Fetch failed:`, err.message)

      if (err.name === "AbortError") {
        return NextResponse.json(
          {
            success: false,
            message: "Request timed out - Laravel server may be down or slow",
            error: "TIMEOUT_ERROR",
          },
          { status: 504 },
        )
      }

      if (err.message.includes("ECONNREFUSED")) {
        return NextResponse.json(
          {
            success: false,
            message: "Cannot connect to Laravel server - check if it's running",
            error: "CONNECTION_REFUSED",
          },
          { status: 503 },
        )
      }

      return NextResponse.json(
        {
          success: false,
          message: `Network error: ${err.message}`,
          error: "NETWORK_ERROR",
        },
        { status: 503 },
      )
    }

    console.log(`[v0] PATCH /api/orders/${id}: Response status:`, response.status)

    let data
    try {
      const responseText = await response.text()
      console.log(`[v0] PATCH /api/orders/${id}: Raw response:`, responseText.substring(0, 500))

      if (!responseText) {
        return NextResponse.json(
          {
            success: false,
            message: "Empty response from Laravel server",
            error: "EMPTY_RESPONSE",
          },
          { status: 502 },
        )
      }

      data = JSON.parse(responseText)
      console.log(`[v0] PATCH /api/orders/${id}: Parsed response data`)
    } catch (parseError) {
      console.error(`[v0] PATCH /api/orders/${id}: Failed to parse Laravel response`)
      return NextResponse.json(
        {
          success: false,
          message: "Invalid JSON response from Laravel server",
          error: "INVALID_JSON_RESPONSE",
        },
        { status: 502 },
      )
    }

    if (!response.ok) {
      console.error(`[v0] PATCH /api/orders/${id}: Laravel API returned error:`, data)
      return NextResponse.json(
        {
          success: false,
          message: data.message || "Failed to update order",
          laravelError: data.error || null,
          laravelStatus: response.status,
        },
        { status: response.status },
      )
    }

    // ===== ENHANCED EMAIL SECTION =====
    console.log(`[v0] PATCH /api/orders/${id}: ===== STARTING EMAIL PROCESS =====`)
    
    // Extract order data - try multiple possible structures
    let orderData = null
    if (data.data) {
      orderData = data.data
      console.log(`[v0] Found orderData in data.data`)
    } else if (data.order) {
      orderData = data.order
      console.log(`[v0] Found orderData in data.order`)
    } else if (data.id) {
      orderData = data
      console.log(`[v0] Using root data object as orderData`)
    }

    console.log(`[v0] Full response structure:`, JSON.stringify(data, null, 2))
    console.log(`[v0] Extracted orderData:`, orderData ? JSON.stringify(orderData, null, 2) : 'NULL')

    // If we don't have order data, fetch it separately
    if (!orderData || !orderData.customer_email) {
      console.log(`[v0] ⚠️ Order data incomplete, fetching full order details from Laravel...`)
      
      try {
        const orderResponse = await fetch(`${laravelUrl}`, {
          method: "GET",
          headers: requestHeaders,
        })

        if (orderResponse.ok) {
          const orderResult = await orderResponse.json()
          orderData = orderResult.data || orderResult
          console.log(`[v0] ✓ Fetched complete order data:`, JSON.stringify(orderData, null, 2))
        } else {
          console.error(`[v0] ❌ Failed to fetch order details: ${orderResponse.status}`)
        }
      } catch (fetchError) {
        console.error(`[v0] ❌ Error fetching order details:`, fetchError)
      }
    }

    // Validate email data
    if (!orderData) {
      console.error(`[v0] ❌ CRITICAL: orderData is null/undefined after all attempts`)
      console.error(`[v0] Response data keys:`, Object.keys(data))
    } else if (!orderData.customer_email) {
      console.error(`[v0] ❌ CRITICAL: customer_email is missing`)
      console.error(`[v0] Available order fields:`, Object.keys(orderData))
      console.error(`[v0] Full orderData:`, JSON.stringify(orderData, null, 2))
    } else {
      console.log(`[v0] ✅ Email validation passed`)
      console.log(`[v0] Customer email: ${orderData.customer_email}`)
      console.log(`[v0] Customer name: ${orderData.customer_name || 'N/A'}`)
      console.log(`[v0] Order number: ${orderData.order_number || 'N/A'}`)
      
      try {
        const emailPayload = {
          orderNumber: orderData.order_number || 'N/A',
          customerName: orderData.customer_name || 'Customer',
          customerEmail: orderData.customer_email,
          orderStatus: body.order_status,
          orderItems: orderData.order_items || orderData.items || [],
          subtotal: orderData.subtotal || 0,
          deliveryFee: orderData.delivery_fee || 0,
          totalAmount: orderData.total_amount || orderData.total || 0,
          deliveryAddress: orderData.delivery_address || '',
          deliveryCity: orderData.delivery_city || '',
          deliveryZipCode: orderData.delivery_zip_code || '',
          paymentMethod: orderData.payment_method || '',
          createdAt: orderData.created_at || new Date().toISOString(),
        }

        console.log(`[v0] 📧 Email payload prepared:`, JSON.stringify(emailPayload, null, 2))
        
        const emailUrl = `${process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'}/api/send-order-email`
        console.log(`[v0] 🌐 Email endpoint URL: ${emailUrl}`)

        const emailResponse = await fetch(emailUrl, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(emailPayload),
        })

        console.log(`[v0] Email response status: ${emailResponse.status}`)
        
        const emailResult = await emailResponse.json()
        console.log(`[v0] Email result:`, JSON.stringify(emailResult, null, 2))
        
        if (emailResult.success) {
          console.log(`[v0] ✅ EMAIL SENT SUCCESSFULLY!`)
        } else {
          console.error(`[v0] ❌ Email failed:`, emailResult.error || emailResult)
        }
      } catch (emailError) {
        console.error(`[v0] ❌ Email exception:`, emailError)
        if (emailError instanceof Error) {
          console.error(`[v0] Error name: ${emailError.name}`)
          console.error(`[v0] Error message: ${emailError.message}`)
          console.error(`[v0] Error stack:`, emailError.stack)
        }
      }
    }

    console.log(`[v0] PATCH /api/orders/${id}: ===== EMAIL PROCESS COMPLETE =====`)
    console.log(`[v0] PATCH /api/orders/${id}: Successfully updated order`)
    return NextResponse.json(data, { status: 200 })
  } catch (error) {
    const err = error as Error
    console.error(`[v0] PATCH /api/orders/[id]: Unexpected error:`, err.message)
    console.error(`[v0] Error stack:`, err.stack)
    return NextResponse.json(
      {
        success: false,
        message: "Internal server error in Next.js API route",
        error: "INTERNAL_ERROR",
      },
      { status: 500 },
    )
  }
}

// PUT method - Alias for PATCH
export async function PUT(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  return PATCH(request, { params })
}

// DELETE method - Delete order
export async function DELETE(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const authToken = request.headers.get("Authorization")

    if (!authToken) {
      console.error("[v0] DELETE /api/orders/[id]: No authorization token provided")
      return NextResponse.json({ success: false, message: "Authorization token required" }, { status: 401 })
    }

    const { id } = await params
    console.log(`[v0] DELETE /api/orders/${id}: Starting request processing`)

    const laravelUrl = `${LARAVEL_API_BASE}/api/orders/${id}`
    const requestHeaders = {
      Authorization: authToken,
      "Content-Type": "application/json",
      Accept: "application/json",
      "X-Admin-Request": "true",
    }

    console.log(`[v0] DELETE /api/orders/${id}: Full Laravel URL:`, laravelUrl)

    let response
    try {
      const controller = new AbortController()
      const timeoutId = setTimeout(() => controller.abort(), 30000)

      console.log(`[v0] DELETE /api/orders/${id}: Making fetch request...`)

      response = await fetch(laravelUrl, {
        method: "DELETE",
        headers: requestHeaders,
        signal: controller.signal,
      })

      clearTimeout(timeoutId)
      console.log(`[v0] DELETE /api/orders/${id}: Fetch completed successfully`)
    } catch (error) {
      const err = error as Error
      console.error(`[v0] DELETE /api/orders/${id}: Fetch failed with error:`, {
        name: err.name,
        message: err.message,
      })

      if (err.name === "AbortError") {
        return NextResponse.json(
          {
            success: false,
            message: "Request timed out - Laravel server may be down or slow",
            error: "TIMEOUT_ERROR",
          },
          { status: 504 },
        )
      }

      if (err.message.includes("ECONNREFUSED")) {
        return NextResponse.json(
          {
            success: false,
            message: "Cannot connect to Laravel server - check if it's running",
            error: "CONNECTION_REFUSED",
          },
          { status: 503 },
        )
      }

      return NextResponse.json(
        {
          success: false,
          message: `Network error: ${err.message}`,
          error: "NETWORK_ERROR",
        },
        { status: 503 },
      )
    }

    console.log(`[v0] DELETE /api/orders/${id}: Response received:`, {
      status: response.status,
      statusText: response.statusText,
      ok: response.ok,
    })

    let data
    try {
      const responseText = await response.text()
      console.log(`[v0] DELETE /api/orders/${id}: Raw response text:`, responseText)

      if (!responseText) {
        console.log(`[v0] DELETE /api/orders/${id}: Empty response, checking status`)
        if (response.ok) {
          return NextResponse.json(
            {
              success: true,
              message: "Order deleted successfully",
            },
            { status: 200 },
          )
        } else {
          return NextResponse.json(
            {
              success: false,
              message: "Empty response from server",
              error: "EMPTY_RESPONSE",
              statusCode: response.status,
            },
            { status: response.status },
          )
        }
      }

      data = JSON.parse(responseText)
      console.log(`[v0] DELETE /api/orders/${id}: Parsed response data:`, data)
    } catch (parseError) {
      const err = parseError as Error
      console.error(`[v0] DELETE /api/orders/${id}: Failed to parse Laravel response:`, err.message)
      return NextResponse.json(
        {
          success: false,
          message: "Invalid JSON response from Laravel server",
          error: "INVALID_JSON_RESPONSE",
          details: err.message,
        },
        { status: 502 },
      )
    }

    if (!response.ok) {
      console.error(`[v0] DELETE /api/orders/${id}: Laravel API returned error:`, data)
      return NextResponse.json(
        {
          success: false,
          message: data.message || "Failed to delete order",
          laravelError: data.error || null,
          laravelStatus: response.status,
        },
        { status: response.status },
      )
    }

    console.log(`[v0] DELETE /api/orders/${id}: Successfully deleted order`)
    return NextResponse.json(data, { status: 200 })
  } catch (error) {
    const err = error as Error
    console.error(`[v0] DELETE /api/orders/[id]: Unexpected error in handler:`, {
      name: err.name,
      message: err.message,
    })
    return NextResponse.json(
      {
        success: false,
        message: "Internal server error in Next.js API route",
        error: "INTERNAL_ERROR",
      },
      { status: 500 },
    )
  }
}
