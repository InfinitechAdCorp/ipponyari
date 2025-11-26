// app/api/testimonials/[id]/route.ts
import { NextResponse } from "next/server"

// Define the params type
type Params = {
  params: Promise<{
    id: string
  }>
}

// GET - Fetch single testimonial
export async function GET(
  request: Request,
  context: Params
) {
  try {
    const apiUrl = process.env.NEXT_PUBLIC_API_URL
    const { id } = await context.params
    
    if (!apiUrl) {
      throw new Error("NEXT_PUBLIC_API_URL is not defined")
    }
    
    const response = await fetch(`${apiUrl}/api/testimonials/${id}`, {
      headers: {
        "Content-Type": "application/json",
      },
      cache: "no-store",
    })
    
    if (!response.ok) {
      throw new Error(`Backend returned ${response.status}: ${response.statusText}`)
    }
    
    const data = await response.json()
    return NextResponse.json(data)
  } catch (error) {
    console.error("Testimonial Fetch Error:", error)
    const errorMessage = error instanceof Error ? error.message : "Unknown error occurred"
    return NextResponse.json(
      { error: "Failed to fetch testimonial", details: errorMessage },
      { status: 500 }
    )
  }
}

// PUT - Update testimonial
export async function PUT(
  request: Request,
  context: Params
) {
  try {
    const body = await request.json()
    const apiUrl = process.env.NEXT_PUBLIC_API_URL
    const { id } = await context.params
    
    if (!apiUrl) {
      throw new Error("NEXT_PUBLIC_API_URL is not defined")
    }
    
    console.log(`Updating testimonial ${id}:`, body)
    
    const response = await fetch(`${apiUrl}/api/testimonials/${id}`, {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(body),
    })
    
    if (!response.ok) {
      const errorText = await response.text()
      console.error("Backend error:", errorText)
      throw new Error(`Backend returned ${response.status}: ${response.statusText}`)
    }
    
    const data = await response.json()
    console.log("Update success:", data)
    return NextResponse.json(data)
  } catch (error) {
    console.error("Testimonials Update Error:", error)
    const errorMessage = error instanceof Error ? error.message : "Unknown error occurred"
    return NextResponse.json(
      { error: "Failed to update testimonial", details: errorMessage },
      { status: 500 }
    )
  }
}

// DELETE - Delete testimonial
export async function DELETE(
  request: Request,
  context: Params
) {
  try {
    const apiUrl = process.env.NEXT_PUBLIC_API_URL
    const { id } = await context.params
    
    if (!apiUrl) {
      throw new Error("NEXT_PUBLIC_API_URL is not defined")
    }
    
    console.log(`Deleting testimonial ${id}`)
    
    const response = await fetch(`${apiUrl}/api/testimonials/${id}`, {
      method: "DELETE",
      headers: {
        "Content-Type": "application/json",
        "Accept": "application/json",
      },
    })
    
    console.log(`Delete response status: ${response.status}`)
    
    if (!response.ok) {
      const errorText = await response.text()
      console.error("Backend error:", errorText)
      throw new Error(`Backend returned ${response.status}: ${errorText}`)
    }
    
    const data = await response.json()
    console.log("Delete success:", data)
    return NextResponse.json(data)
  } catch (error) {
    console.error("Testimonials Delete Error:", error)
    const errorMessage = error instanceof Error ? error.message : "Unknown error occurred"
    return NextResponse.json(
      { error: "Failed to delete testimonial", details: errorMessage },
      { status: 500 }
    )
  }
}
