import { NextRequest, NextResponse } from "next/server"
import nodemailer from "nodemailer"

const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST,
  port: parseInt(process.env.SMTP_PORT || "587"),
  secure: process.env.SMTP_SECURE === "true",
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS,
  },
})

interface EmailRequest {
  action: "confirm" | "decline"
  declineReason?: string
  reservation: {
    name: string
    email: string
    date: string
    time: string
    guests: number
    special_requests?: string
  }
}

export async function POST(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const body: EmailRequest = await request.json()
    const { action, declineReason, reservation } = body

    if (!reservation.email) {
      return NextResponse.json(
        { success: false, error: "No email address provided" },
        { status: 400 }
      )
    }

    const formatDate = (dateString: string) => {
      const date = new Date(dateString)
      return date.toLocaleDateString("en-US", {
        weekday: "long",
        year: "numeric",
        month: "long",
        day: "numeric",
      })
    }

    const formatTime = (timeString: string) => {
      const [hours, minutes] = timeString.split(":")
      const hour = parseInt(hours)
      const period = hour >= 12 ? "PM" : "AM"
      const displayHour = hour % 12 || 12
      return `${displayHour}:${minutes || "00"} ${period}`
    }

    let subject = ""
    let htmlContent = ""

    if (action === "confirm") {
      subject = "Reservation Confirmed - Izakaya Tori Ichizu"
      htmlContent = `
        <!DOCTYPE html>
        <html>
        <head>
          <meta charset="utf-8">
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
          <title>Reservation Confirmed</title>
        </head>
        <body style="margin: 0; padding: 0; font-family: Arial, sans-serif; background-color: #f9fafb;">
          <table width="100%" cellpadding="0" cellspacing="0" style="background-color: #f9fafb; padding: 20px;">
            <tr>
              <td align="center">
                <table width="600" cellpadding="0" cellspacing="0" style="background-color: #ffffff; border-radius: 8px; box-shadow: 0 2px 8px rgba(0,0,0,0.1);">
                  <!-- Header -->
                  <tr>
                    <td style="background: linear-gradient(135deg, #f97316 0%, #dc2626 100%); padding: 30px; text-align: center; border-radius: 8px 8px 0 0;">
                      <h1 style="color: #ffffff; margin: 0; font-size: 28px;">Reservation Confirmed! ✓</h1>
                    </td>
                  </tr>
                  
                  <!-- Content -->
                  <tr>
                    <td style="padding: 40px 30px;">
                      <p style="font-size: 16px; color: #374151; margin: 0 0 20px;">Dear ${reservation.name},</p>
                      
                      <p style="font-size: 16px; color: #374151; margin: 0 0 30px;">Great news! Your reservation at <strong>Izakaya Tori Ichizu</strong> has been confirmed.</p>
                      
                      <!-- Reservation Details Box -->
                      <table width="100%" cellpadding="0" cellspacing="0" style="background-color: #fef3c7; border-left: 4px solid #f59e0b; border-radius: 4px; margin-bottom: 30px;">
                        <tr>
                          <td style="padding: 20px;">
                            <h2 style="color: #92400e; margin: 0 0 15px; font-size: 18px;">Reservation Details</h2>
                            <table width="100%" cellpadding="8" cellspacing="0">
                              <tr>
                                <td style="color: #78350f; font-weight: bold; width: 30%;">Date:</td>
                                <td style="color: #78350f;">${formatDate(reservation.date)}</td>
                              </tr>
                              <tr>
                                <td style="color: #78350f; font-weight: bold;">Time:</td>
                                <td style="color: #78350f;">${formatTime(reservation.time)}</td>
                              </tr>
                              <tr>
                                <td style="color: #78350f; font-weight: bold;">Guests:</td>
                                <td style="color: #78350f;">${reservation.guests} ${reservation.guests > 1 ? "people" : "person"}</td>
                              </tr>
                              ${
                                reservation.special_requests
                                  ? `
                              <tr>
                                <td style="color: #78350f; font-weight: bold; vertical-align: top;">Special Requests:</td>
                                <td style="color: #78350f;">${reservation.special_requests}</td>
                              </tr>
                              `
                                  : ""
                              }
                            </table>
                          </td>
                        </tr>
                      </table>
                      
                      <p style="font-size: 16px; color: #374151; margin: 0 0 20px;">We look forward to serving you! If you need to make any changes to your reservation, please contact us as soon as possible.</p>
                      
                      <div style="background-color: #f3f4f6; padding: 20px; border-radius: 4px; margin-top: 20px;">
                        <p style="margin: 0; font-size: 14px; color: #6b7280; text-align: center;">
                          For any inquiries, please contact us at:<br>
                          <strong style="color: #374151;">${process.env.ADMIN_EMAIL}</strong>
                        </p>
                      </div>
                    </td>
                  </tr>
                  
                  <!-- Footer -->
                  <tr>
                    <td style="background-color: #f9fafb; padding: 20px; text-align: center; border-radius: 0 0 8px 8px;">
                      <p style="margin: 0; font-size: 14px; color: #6b7280;">
                        © ${new Date().getFullYear()} Izakaya Tori Ichizu. All rights reserved.
                      </p>
                    </td>
                  </tr>
                </table>
              </td>
            </tr>
          </table>
        </body>
        </html>
      `
    } else if (action === "decline") {
      subject = "Reservation Update -Izakaya Tori Ichizu"
      htmlContent = `
        <!DOCTYPE html>
        <html>
        <head>
          <meta charset="utf-8">
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
          <title>Reservation Update</title>
        </head>
        <body style="margin: 0; padding: 0; font-family: Arial, sans-serif; background-color: #f9fafb;">
          <table width="100%" cellpadding="0" cellspacing="0" style="background-color: #f9fafb; padding: 20px;">
            <tr>
              <td align="center">
                <table width="600" cellpadding="0" cellspacing="0" style="background-color: #ffffff; border-radius: 8px; box-shadow: 0 2px 8px rgba(0,0,0,0.1);">
                  <!-- Header -->
                  <tr>
                    <td style="background: linear-gradient(135deg, #dc2626 0%, #991b1b 100%); padding: 30px; text-align: center; border-radius: 8px 8px 0 0;">
                      <h1 style="color: #ffffff; margin: 0; font-size: 28px;">Reservation Update</h1>
                    </td>
                  </tr>
                  
                  <!-- Content -->
                  <tr>
                    <td style="padding: 40px 30px;">
                      <p style="font-size: 16px; color: #374151; margin: 0 0 20px;">Dear ${reservation.name},</p>
                      
                      <p style="font-size: 16px; color: #374151; margin: 0 0 30px;">We regret to inform you that we are unable to accommodate your reservation at <strong>Izakaya Tori Ichizu</strong> for the following date and time:</p>
                      
                      <!-- Reservation Details Box -->
                      <table width="100%" cellpadding="0" cellspacing="0" style="background-color: #fee2e2; border-left: 4px solid #dc2626; border-radius: 4px; margin-bottom: 30px;">
                        <tr>
                          <td style="padding: 20px;">
                            <h2 style="color: #991b1b; margin: 0 0 15px; font-size: 18px;">Original Reservation</h2>
                            <table width="100%" cellpadding="8" cellspacing="0">
                              <tr>
                                <td style="color: #7f1d1d; font-weight: bold; width: 30%;">Date:</td>
                                <td style="color: #7f1d1d;">${formatDate(reservation.date)}</td>
                              </tr>
                              <tr>
                                <td style="color: #7f1d1d; font-weight: bold;">Time:</td>
                                <td style="color: #7f1d1d;">${formatTime(reservation.time)}</td>
                              </tr>
                              <tr>
                                <td style="color: #7f1d1d; font-weight: bold;">Guests:</td>
                                <td style="color: #7f1d1d;">${reservation.guests} ${reservation.guests > 1 ? "people" : "person"}</td>
                              </tr>
                            </table>
                          </td>
                        </tr>
                      </table>
                      
                      ${
                        declineReason
                          ? `
                      <div style="background-color: #fef3c7; border-left: 4px solid #f59e0b; padding: 20px; border-radius: 4px; margin-bottom: 30px;">
                        <h3 style="color: #92400e; margin: 0 0 10px; font-size: 16px;">Reason:</h3>
                        <p style="color: #78350f; margin: 0; font-size: 15px;">${declineReason}</p>
                      </div>
                      `
                          : ""
                      }
                      
                      <p style="font-size: 16px; color: #374151; margin: 0 0 20px;">We apologize for any inconvenience this may cause. If you would like to make a reservation for a different date or time, please feel free to contact us or make a new booking through our website.</p>
                      
                      <div style="background-color: #f3f4f6; padding: 20px; border-radius: 4px; margin-top: 20px;">
                        <p style="margin: 0; font-size: 14px; color: #6b7280; text-align: center;">
                          For assistance or to reschedule, please contact us at:<br>
                          <strong style="color: #374151;">${process.env.ADMIN_EMAIL}</strong>
                        </p>
                      </div>
                    </td>
                  </tr>
                  
                  <!-- Footer -->
                  <tr>
                    <td style="background-color: #f9fafb; padding: 20px; text-align: center; border-radius: 0 0 8px 8px;">
                      <p style="margin: 0; font-size: 14px; color: #6b7280;">
                        © ${new Date().getFullYear()} Izakaya Tori Ichizu. All rights reserved.
                      </p>
                    </td>
                  </tr>
                </table>
              </td>
            </tr>
          </table>
        </body>
        </html>
      `
    }

    await transporter.sendMail({
      from: `"Izakaya Tori Ichizu" <${process.env.SMTP_FROM}>`,
      to: reservation.email,
      subject,
      html: htmlContent,
    })

    return NextResponse.json({
      success: true,
      message: "Email sent successfully",
    })
  } catch (error) {
    console.error("Email error:", error)
    return NextResponse.json(
      { success: false, error: "Failed to send email" },
      { status: 500 }
    )
  }
}
