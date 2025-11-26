// lib/orderEmail.ts
import nodemailer from 'nodemailer';

// Email configuration
const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST,
  port: parseInt(process.env.SMTP_PORT || '587'),
  secure: process.env.SMTP_SECURE === 'true',
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS,
  },
});

// Verify transporter configuration
transporter.verify((error, success) => {
  if (error) {
    console.error('Order email transporter verification failed:', error);
  } else {
    console.log('Order email server is ready to send messages');
  }
});

interface OrderItem {
  name: string;
  quantity: number;
  price: number;
  description?: string;
  category?: string;
  is_spicy?: boolean;
  is_vegetarian?: boolean;
}

interface OrderEmailData {
  orderNumber: string;
  customerName: string;
  customerEmail: string;
  orderStatus: string;
  orderItems: OrderItem[];
  subtotal: number;
  deliveryFee: number;
  totalAmount: number;
  deliveryAddress: string;
  deliveryCity: string;
  deliveryZipCode: string;
  paymentMethod: string;
  createdAt: string;
}

// Email templates for different order statuses
const getOrderEmailTemplate = (status: string, data: OrderEmailData): { subject: string; html: string } => {
  const baseStyles = `
    <style>
      body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; margin: 0; padding: 0; }
      .container { max-width: 600px; margin: 0 auto; padding: 0; }
      .header { background: linear-gradient(135deg, #f97316 0%, #dc2626 100%); color: white; padding: 30px; text-align: center; border-radius: 10px 10px 0 0; }
      .content { background: #fff; padding: 30px; border: 1px solid #e5e7eb; border-top: none; }
      .status-badge { display: inline-block; padding: 8px 16px; border-radius: 20px; font-weight: bold; margin: 10px 0; }
      .pending { background: #fef3c7; color: #92400e; }
      .confirmed { background: #dbeafe; color: #1e40af; }
      .preparing { background: #fed7aa; color: #9a3412; }
      .ready { background: #d1fae5; color: #065f46; }
      .out_for_delivery { background: #e9d5ff; color: #6b21a8; }
      .delivered { background: #d1fae5; color: #065f46; }
      .cancelled { background: #fee2e2; color: #991b1b; }
      .order-details { background: #f9fafb; padding: 20px; border-radius: 8px; margin: 20px 0; }
      .item-row { display: flex; justify-content: space-between; padding: 10px 0; border-bottom: 1px solid #e5e7eb; }
      .total-row { font-weight: bold; font-size: 18px; color: #059669; margin-top: 10px; }
      .footer { text-align: center; padding: 20px; color: #6b7280; font-size: 14px; background: #f9fafb; border-radius: 0 0 10px 10px; }
      .button { display: inline-block; padding: 12px 24px; background: linear-gradient(135deg, #f97316 0%, #dc2626 100%); color: white; text-decoration: none; border-radius: 6px; margin: 10px 0; }
      .alert-box { padding: 15px; border-radius: 8px; margin: 20px 0; }
      .alert-info { background: #dbeafe; color: #1e40af; }
      .alert-success { background: #d1fae5; color: #065f46; }
      .alert-warning { background: #fef3c7; color: #92400e; }
      .alert-danger { background: #fee2e2; color: #991b1b; }
    </style>
  `;

  const statusMessages: Record<string, { title: string; message: string }> = {
    pending: {
      title: 'Order Received!',
      message: 'We have received your order and it is being processed.',
    },
    confirmed: {
      title: 'Order Confirmed!',
      message: 'Your order has been confirmed and will be prepared shortly.',
    },
    preparing: {
      title: 'Preparing Your Order',
      message: 'Our chefs are carefully preparing your delicious meal!',
    },
    ready: {
      title: 'Order Ready!',
      message: 'Your order is ready and will be dispatched for delivery soon.',
    },
    out_for_delivery: {
      title: 'Out for Delivery',
      message: 'Your order is on its way! Our rider will deliver it shortly.',
    },
    delivered: {
      title: 'Order Delivered!',
      message: 'Your order has been delivered. Enjoy your meal!',
    },
    cancelled: {
      title: 'Order Cancelled',
      message: 'Your order has been cancelled. If you have any questions, please contact us.',
    },
  };

  const statusInfo = statusMessages[status] || statusMessages.pending;

  const itemsHtml = data.orderItems.map(item => `
    <div class="item-row">
      <div>
        <strong>${item.name}</strong><br>
        <small>Qty: ${item.quantity}</small>
      </div>
      <div>₱${(item.price * item.quantity).toFixed(2)}</div>
    </div>
  `).join('');

  const html = `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="UTF-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      ${baseStyles}
    </head>
    <body>
      <div class="container">
        <div class="header">
          <h1 style="margin: 0; font-size: 28px;">Ipponyari Japanese Restaurant</h1>
          <p style="margin: 10px 0 0 0; opacity: 0.9;">Order Update Notification</p>
        </div>
        
        <div class="content">
          <h2 style="color: #f97316; margin-top: 0;">${statusInfo.title}</h2>
          
          <p>Hi <strong>${data.customerName}</strong>,</p>
          
          <p>${statusInfo.message}</p>
          
          <div style="text-align: center; margin: 20px 0;">
            <span class="status-badge ${status}">${status.replace('_', ' ').toUpperCase()}</span>
          </div>
          
          <div class="order-details">
            <h3 style="margin-top: 0; color: #374151;">Order Details</h3>
            <p><strong>Order Number:</strong> #${data.orderNumber}</p>
            <p><strong>Order Date:</strong> ${new Date(data.createdAt).toLocaleDateString('en-US', { 
              year: 'numeric', 
              month: 'long', 
              day: 'numeric',
              hour: '2-digit',
              minute: '2-digit'
            })}</p>
            
            <h4 style="color: #374151; margin-top: 20px;">Items Ordered:</h4>
            ${itemsHtml}
            
            <div style="margin-top: 15px;">
              <div class="total-row" style="display: flex; justify-content: space-between; padding: 10px 0; border-top: 2px solid #059669;">
                <span>Total Amount:</span>
                <span>₱${data.totalAmount.toFixed(2)}</span>
              </div>
            </div>
            
            <h4 style="color: #374151; margin-top: 20px;">Delivery Information:</h4>
            <p style="margin: 5px 0;">
              <strong>Address:</strong><br>
              ${data.deliveryAddress}<br>
              ${data.deliveryCity}, ${data.deliveryZipCode}
            </p>
            <p style="margin: 5px 0;">
              <strong>Payment Method:</strong> ${data.paymentMethod.toUpperCase()}
            </p>
          </div>
          
          ${status === 'out_for_delivery' ? `
            <div class="alert-box alert-warning">
              <p style="margin: 0;">
                <strong>Track your delivery:</strong> Our rider is on the way to your location. 
                Please ensure someone is available to receive the order.
              </p>
            </div>
          ` : ''}

          ${status === 'delivered' ? `
            <div class="alert-box alert-success">
              <p style="margin: 0;">
                <strong>Enjoy your meal!</strong> We hope you love your order. 
                Your feedback is valuable to us!
              </p>
            </div>
          ` : ''}

          ${status === 'cancelled' ? `
            <div class="alert-box alert-danger">
              <p style="margin: 0;">
                <strong>Need Help?</strong> If you have any questions about this cancellation, 
                please contact our support team at ${process.env.ADMIN_EMAIL}
              </p>
            </div>
          ` : ''}
          
          <p style="margin-top: 30px; font-size: 14px; color: #6b7280;">
            If you have any questions or concerns, please don't hesitate to contact us at 
            <a href="mailto:${process.env.ADMIN_EMAIL}" style="color: #f97316;">${process.env.ADMIN_EMAIL}</a>
          </p>
        </div>
        
        <div class="footer">
          <p>Thank you for choosing Ipponyari Japanese Restaurant!</p>
          <p style="font-size: 12px; margin-top: 10px;">
            This is an automated message. Please do not reply to this email.
          </p>
          <p style="font-size: 12px;">
            © ${new Date().getFullYear()} Ipponyari Japanese Restaurant. All rights reserved.
          </p>
        </div>
      </div>
    </body>
    </html>
  `;

  return {
    subject: `Order #${data.orderNumber} - ${statusInfo.title}`,
    html,
  };
};

// Main function to send order status email
export async function sendOrderStatusEmail(
  orderStatus: string,
  orderData: OrderEmailData
): Promise<{ success: boolean; message: string; error?: any }> {
  try {
    console.log('[OrderEmail] Preparing to send email for order:', orderData.orderNumber);
    console.log('[OrderEmail] Status:', orderStatus);
    console.log('[OrderEmail] Customer email:', orderData.customerEmail);

    const { subject, html } = getOrderEmailTemplate(orderStatus, orderData);

    const mailOptions = {
      from: `"Ipponyari Japanese Restaurant" <${process.env.SMTP_FROM}>`,
      to: orderData.customerEmail,
      subject,
      html,
    };

    console.log('[OrderEmail] Sending email...');
    const info = await transporter.sendMail(mailOptions);
    console.log('[OrderEmail] Email sent successfully. Message ID:', info.messageId);

    if (['pending', 'cancelled'].includes(orderStatus)) {
      console.log('[OrderEmail] Sending admin notification...');
      await transporter.sendMail({
        from: `"Ipponyari Japanese Restaurant" <${process.env.SMTP_FROM}>`,
        to: process.env.ADMIN_EMAIL,
        subject: `[Admin] Order #${orderData.orderNumber} - ${orderStatus.toUpperCase()}`,
        html: `
          <div style="font-family: Arial, sans-serif; padding: 20px;">
            <h2 style="color: #f97316;">Order Status Update - Admin Notification</h2>
            <p>Order <strong>#${orderData.orderNumber}</strong> status changed to: <strong>${orderStatus.toUpperCase()}</strong></p>
            <p><strong>Customer:</strong> ${orderData.customerName} (${orderData.customerEmail})</p>
            <p><strong>Total Amount:</strong> ₱${orderData.totalAmount.toFixed(2)}</p>
          </div>
        `,
      });
      console.log('[OrderEmail] Admin notification sent successfully');
    }

    return { success: true, message: 'Email sent successfully' };
  } catch (error) {
    console.error('[OrderEmail] Error sending order status email:', error);
    return { success: false, message: 'Failed to send email', error };
  }
}
