"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog"
import {
  CheckCircle,
  ChevronLeft,
  ChevronRight,
  Clock,
  Loader2,
  Plus,
  XCircle,
  Users,
  Mail,
  ThumbsDown,
} from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar"
import { AppSidebar } from "@/components/app-sidebar"
import { useIsMobile } from "@/hooks/use-mobile"
import { useToast } from "@/hooks/use-toast"
import { Toaster } from "@/components/ui/toaster"
import { Label } from "@/components/ui/label"
import { Checkbox } from "@/components/ui/checkbox"

interface Reservation {
  id: number
  name: string
  email: string
  phone: string
  date: string
  time: string
  guests: number
  special_requests?: string
  status: "pending" | "confirmed" | "cancelled"
  created_at: string
  is_walkin?: boolean
}

type ReservationStatus = "pending" | "confirmed" | "cancelled"

const eventStatuses = [
  { value: "pending", label: "Pending", color: "bg-yellow-100 text-yellow-800", icon: Clock },
  { value: "confirmed", label: "Confirmed", color: "bg-blue-100 text-blue-800", icon: CheckCircle },
  { value: "completed", label: "Completed", color: "bg-green-100 text-green-800", icon: CheckCircle },
  { value: "cancelled", label: "Cancelled", color: "bg-red-100 text-red-800", icon: XCircle },
]

export default function ReservationsAdmin() {
  const [reservations, setReservations] = useState<Reservation[]>([])
  const [loading, setLoading] = useState(true)
  const [currentDate, setCurrentDate] = useState(new Date())
  const [selectedReservation, setSelectedReservation] = useState<Reservation | null>(null)
  const [isAddingReservation, setIsAddingReservation] = useState(false)
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false)
  const [declineDialogOpen, setDeclineDialogOpen] = useState(false)
  const [declineReason, setDeclineReason] = useState("")
  const [reservationToDelete, setReservationToDelete] = useState<number | null>(null)
  const [viewedReservations, setViewedReservations] = useState<Set<number>>(new Set())
  const [sendingEmail, setSendingEmail] = useState(false)
  const isMobile = useIsMobile()
  const { toast } = useToast()

  const [formData, setFormData] = useState({
    name: "",
    email: "",
    phone: "",
    date: "",
    time: "",
    guests: 1,
    special_requests: "",
    status: "confirmed" as ReservationStatus,
    is_walkin: true,
  })

  useEffect(() => {
    fetchReservations()
    const stored = localStorage.getItem("viewedReservations")
    if (stored) {
      setViewedReservations(new Set(JSON.parse(stored)))
    }
  }, [])

  function getAuthHeaders() {
    const token = localStorage.getItem("auth_token")
    const headers: Record<string, string> = {
      "Content-Type": "application/json",
    }
    if (token) {
      headers["Authorization"] = `Bearer ${token}`
    }
    return headers
  }

  async function fetchReservations() {
    try {
      setLoading(true)
      const response = await fetch("/api/reservations", {
        headers: getAuthHeaders(),
      })

      if (!response.ok) throw new Error("Failed to fetch")

      const data = await response.json()
      let reservationList = []

      if (data.success && data.data && Array.isArray(data.data)) {
        reservationList = data.data
      } else if (Array.isArray(data)) {
        reservationList = data
      } else if (data.data && Array.isArray(data.data)) {
        reservationList = data.data
      }

      setReservations(reservationList)
    } catch (error) {
      console.error("Error fetching reservations:", error)
      setReservations([])
      toast({
        title: "Error",
        description: "Failed to load reservations",
        variant: "destructive",
      })
    } finally {
      setLoading(false)
    }
  }

  function getDaysInMonth(date: Date) {
    const year = date.getFullYear()
    const month = date.getMonth()
    const firstDay = new Date(year, month, 1)
    const lastDay = new Date(year, month + 1, 0)
    const daysInMonth = lastDay.getDate()
    const startingDayOfWeek = firstDay.getDay()

    const days = []

    for (let i = 0; i < startingDayOfWeek; i++) {
      days.push(null)
    }

    for (let day = 1; day <= daysInMonth; day++) {
      days.push(new Date(year, month, day))
    }

    return days
  }

  function getReservationsForDate(date: Date | null) {
    if (!date) return []

    const year = date.getFullYear()
    const month = String(date.getMonth() + 1).padStart(2, "0")
    const day = String(date.getDate()).padStart(2, "0")
    const dateStr = `${year}-${month}-${day}`

    return reservations.filter((res) => {
      const resDate = res.date.substring(0, 10)
      return resDate === dateStr
    })
  }

  function previousMonth() {
    setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() - 1))
  }

  function nextMonth() {
    setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() + 1))
  }

  function goToToday() {
    setCurrentDate(new Date())
  }

  function formatMonthYear(date: Date) {
    return date.toLocaleDateString("en-US", { month: "long", year: "numeric" })
  }

  function isToday(date: Date | null) {
    if (!date) return false
    const today = new Date()
    return date.toDateString() === today.toDateString()
  }

  function formatDate(dateString: string) {
    const date = new Date(dateString)
    return date.toLocaleDateString("en-US", {
      year: "numeric",
      month: "long",
      day: "numeric",
    })
  }

  function formatTime(timeString: string) {
    const [hours, minutes] = timeString.split(":")
    const hour = Number.parseInt(hours)
    const minute = minutes || "00"
    const period = hour >= 12 ? "PM" : "AM"
    const displayHour = hour % 12 || 12
    return `${displayHour}:${minute} ${period}`
  }

  function isNewReservation(createdAt: string, reservationId: number) {
    if (viewedReservations.has(reservationId)) {
      return false
    }

    const created = new Date(createdAt)
    const now = new Date()
    const hoursDiff = (now.getTime() - created.getTime()) / (1000 * 60 * 60)
    return hoursDiff <= 48
  }

  function markAsViewed(reservationId: number) {
    const newViewed = new Set(viewedReservations)
    newViewed.add(reservationId)
    setViewedReservations(newViewed)
    localStorage.setItem("viewedReservations", JSON.stringify(Array.from(newViewed)))
  }

  async function handleCreateReservation() {
    try {
      const response = await fetch("/api/reservations", {
        method: "POST",
        headers: getAuthHeaders(),
        body: JSON.stringify(formData),
      })

      if (!response.ok) throw new Error("Failed to create reservation")

      toast({
        title: "Success",
        description: formData.is_walkin ? "Walk-in customer added successfully" : "Reservation created successfully",
      })

      setFormData({
        name: "",
        email: "",
        phone: "",
        date: "",
        time: "",
        guests: 1,
        special_requests: "",
        status: "confirmed",
        is_walkin: true,
      })
      setIsAddingReservation(false)
      fetchReservations()
    } catch (error) {
      console.error("Error creating reservation:", error)
      toast({
        title: "Error",
        description: "Failed to create reservation",
        variant: "destructive",
      })
    }
  }

  async function handleConfirmReservation() {
    if (!selectedReservation) return

    try {
      setSendingEmail(true)

      // Update status to confirmed
      await handleStatusChange(selectedReservation.id, "confirmed", false)

      // Send confirmation email
      if (selectedReservation.email) {
        const emailResponse = await fetch(`/api/reservations/${selectedReservation.id}/email`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            action: "confirm",
            reservation: {
              name: selectedReservation.name,
              email: selectedReservation.email,
              date: selectedReservation.date,
              time: selectedReservation.time,
              guests: selectedReservation.guests,
              special_requests: selectedReservation.special_requests,
            },
          }),
        })

        if (emailResponse.ok) {
          toast({
            title: "Success",
            description: "Reservation confirmed and email sent to customer",
          })
        } else {
          toast({
            title: "Partially Successful",
            description: "Reservation confirmed but email failed to send",
            variant: "destructive",
          })
        }
      } else {
        toast({
          title: "Success",
          description: "Reservation confirmed (no email on file)",
        })
      }
    } catch (error) {
      console.error("Error confirming reservation:", error)
      toast({
        title: "Error",
        description: "Failed to confirm reservation",
        variant: "destructive",
      })
    } finally {
      setSendingEmail(false)
    }
  }

  async function handleDeclineReservation() {
    if (!selectedReservation) return

    try {
      setSendingEmail(true)

      // Update status to cancelled
      await handleStatusChange(selectedReservation.id, "cancelled", false)

      // Send decline email
      if (selectedReservation.email) {
        const emailResponse = await fetch(`/api/reservations/${selectedReservation.id}/email`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            action: "decline",
            declineReason: declineReason || undefined,
            reservation: {
              name: selectedReservation.name,
              email: selectedReservation.email,
              date: selectedReservation.date,
              time: selectedReservation.time,
              guests: selectedReservation.guests,
              special_requests: selectedReservation.special_requests,
            },
          }),
        })

        if (emailResponse.ok) {
          toast({
            title: "Success",
            description: "Reservation declined and email sent to customer",
          })
        } else {
          toast({
            title: "Partially Successful",
            description: "Reservation declined but email failed to send",
            variant: "destructive",
          })
        }
      } else {
        toast({
          title: "Success",
          description: "Reservation declined (no email on file)",
        })
      }

      setDeclineDialogOpen(false)
      setDeclineReason("")
    } catch (error) {
      console.error("Error declining reservation:", error)
      toast({
        title: "Error",
        description: "Failed to decline reservation",
        variant: "destructive",
      })
    } finally {
      setSendingEmail(false)
    }
  }

  async function handleDelete(id: number) {
    try {
      const response = await fetch(`/api/reservations/${id}`, {
        method: "DELETE",
        headers: getAuthHeaders(),
      })

      if (!response.ok) throw new Error("Failed to delete")

      toast({
        title: "Success",
        description: "Reservation deleted successfully",
      })

      setSelectedReservation(null)
      setDeleteDialogOpen(false)
      setReservationToDelete(null)
      fetchReservations()
    } catch (error) {
      console.error("Error deleting reservation:", error)
      toast({
        title: "Error",
        description: "Failed to delete reservation",
        variant: "destructive",
      })
    }
  }

  function openDeleteDialog(id: number) {
    setReservationToDelete(id)
    setDeleteDialogOpen(true)
  }

  function openDeclineDialog() {
    setDeclineDialogOpen(true)
  }

  async function handleStatusChange(id: number, newStatus: ReservationStatus, showToast = true) {
    try {
      const response = await fetch(`/api/reservations/${id}`, {
        method: "PUT",
        headers: getAuthHeaders(),
        body: JSON.stringify({ status: newStatus }),
      })

      if (!response.ok) throw new Error("Failed to update")

      if (showToast) {
        toast({
          title: "Success",
          description: "Status updated successfully",
        })
      }

      fetchReservations()
      if (selectedReservation?.id === id) {
        setSelectedReservation({ ...selectedReservation, status: newStatus })
      }
    } catch (error) {
      console.error("Error updating status:", error)
      if (showToast) {
        toast({
          title: "Error",
          description: "Failed to update status",
          variant: "destructive",
        })
      }
      throw error
    }
  }

  const getStatusBadge = (status: string) => {
    const statusInfo = eventStatuses.find((s) => s.value === status)
    if (!statusInfo) return null

    const Icon = statusInfo.icon
    return (
      <Badge className={`text-xs px-2 py-1 ${statusInfo.color}`}>
        <Icon className="w-3 h-3 mr-1" />
        {statusInfo.label}
      </Badge>
    )
  }

  const days = getDaysInMonth(currentDate)
  const weekDays = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"]

  if (loading) {
    return (
      <SidebarProvider defaultOpen={!isMobile}>
        <div className="flex min-h-screen w-full bg-gradient-to-br from-red-50 to-rose-50">
          <AppSidebar />
          <div className={`flex-1 min-w-0 ${isMobile ? "ml-0" : "ml-72"}`}>
            <div className="flex items-center justify-center min-h-screen w-full">
              <div className="flex items-center gap-2 bg-white/80 backdrop-blur-sm px-6 py-4 rounded-xl shadow-lg">
                <Loader2 className="h-6 w-6 animate-spin text-[#dc143c]" />
                <span className="text-gray-700 font-medium">Loading reservations...</span>
              </div>
            </div>
          </div>
        </div>
      </SidebarProvider>
    )
  }

  return (
    <SidebarProvider defaultOpen={!isMobile}>
      <div className="flex min-h-screen w-full bg-gradient-to-br from-red-50 to-rose-50">
        <AppSidebar />
        <div className={`flex-1 min-w-0 ${isMobile ? "ml-0" : "ml-60"}`}>
          {isMobile && (
            <div className="sticky top-0 z-50 flex h-12 items-center gap-2 border-b bg-white/90 backdrop-blur-sm px-4 md:hidden shadow-sm">
              <SidebarTrigger className="-ml-1" />
              <span className="text-sm font-semibold bg-gradient-to-r from-[#dc143c] to-[#b91c1c] bg-clip-text text-transparent">
                Reservations Calendar
              </span>
            </div>
          )}
          <main className="flex-1 overflow-auto p-3 sm:p-4 md:p-6">
            <div className="w-full space-y-4 sm:space-y-6">
              <div className="justify-between space-y-2">
                <div className="bg-white/70 backdrop-blur-sm rounded-xl p-6 shadow-lg border border-red-100 grid grid-cols-[repeat(auto-fit,minmax(250px,1fr))]">
                  <div className="space-y-1">
                    <h1 className="sm:text-4xl text-3xl pb-2 font-bold bg-gradient-to-r from-[#dc143c] to-[#b91c1c] bg-clip-text text-transparent">
                      Reservation Management
                    </h1>
                    <p className="text-sm sm:text-base text-gray-600 mt-1">
                      Effortlessly oversee all table bookings in one place.
                    </p>
                  </div>
                </div>
              </div>

              <div className="rounded-lg p-4 max-w-auto mx-auto flex-1 bg-white/70 backdrop-blur-sm shadow-lg border border-red-100 hover:shadow-xl transition-all duration-200">
                <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-6 md:mb-8">
                  <div className="flex items-center gap-2 sm:gap-4">
                    <h2 className="text-xl sm:text-2xl font-bold">{formatMonthYear(currentDate)}</h2>
                    <Button variant="outline" size="sm" onClick={goToToday}>
                      Today
                    </Button>
                  </div>
                  <div className="flex items-center gap-2 w-full sm:w-auto">
                    <Button variant="outline" size="icon" onClick={previousMonth}>
                      <ChevronLeft className="w-4 h-4" />
                    </Button>
                    <Button variant="outline" size="icon" onClick={nextMonth}>
                      <ChevronRight className="w-4 h-4" />
                    </Button>
                    <Button
                      onClick={() => setIsAddingReservation(true)}
                      className="flex-1 sm:flex-none bg-gradient-to-r from-[#dc143c] to-[#b91c1c] hover:from-[#b91c1c] hover:to-[#991b1b] text-white font-semibold shadow-lg"
                    >
                      <Plus className="w-4 h-4 mr-2" />
                      <span className="hidden sm:inline">Add Walk-in</span>
                      <span className="sm:hidden">Add</span>
                    </Button>
                  </div>
                </div>

                <div className="grid grid-cols-7 gap-1 sm:gap-2">
                  {weekDays.map((day) => (
                    <div key={day} className="p-1 sm:p-2 text-center font-semibold text-xs sm:text-sm text-gray-600">
                      <span className="hidden sm:inline">{day}</span>
                      <span className="sm:hidden">{day.substring(0, 1)}</span>
                    </div>
                  ))}

                  {days.map((date, index) => {
                    const dayReservations = getReservationsForDate(date)

                    return (
                      <Card
                        key={index}
                        className={`min-h-[80px] sm:min-h-[100px] lg:min-h-[120px] ${!date ? "invisible" : ""} ${
                          isToday(date) ? "ring-2 ring-blue-500" : ""
                        }`}
                      >
                        <CardContent className="p-1 sm:p-2">
                          {date && (
                            <>
                              <div className="text-xs sm:text-sm font-semibold mb-1 sm:mb-2 text-gray-700">
                                {date.getDate()}
                              </div>
                              <div className="space-y-0.5 sm:space-y-1">
                                {dayReservations.map((reservation) => {
                                  const isNew = isNewReservation(reservation.created_at, reservation.id)
                                  const isWalkIn = reservation.is_walkin
                                  return (
                                    <button
                                      key={reservation.id}
                                      onClick={() => {
                                        setSelectedReservation(reservation)
                                        markAsViewed(reservation.id)
                                      }}
                                      className={`w-full text-left px-1 sm:px-2 py-1 rounded text-[10px] sm:text-xs transition-colors font-medium relative group
                                        ${
                                          isNew
                                            ? "bg-gradient-to-r from-blue-500 to-blue-600 hover:from-blue-600 hover:to-blue-700 text-white shadow-md"
                                            : isWalkIn
                                              ? "bg-gradient-to-r from-purple-100 to-pink-100 hover:from-purple-200 hover:to-pink-200 text-purple-800 border border-purple-300"
                                              : "bg-green-100 hover:bg-green-200 text-green-800"
                                        }`}
                                    >
                                      <div className="flex items-center justify-between gap-1">
                                        <span className="truncate flex items-center gap-1">
                                          {isWalkIn && <Users className="w-3 h-3 inline" />}
                                          <span className="hidden sm:inline">
                                            {reservation.time.substring(0, 5)} -{" "}
                                          </span>
                                          {reservation.name}
                                        </span>
                                        {isNew && (
                                          <span className="inline-flex items-center px-1.5 py-0.5 rounded text-[8px] sm:text-[10px] font-bold bg-yellow-400 text-yellow-900 animate-pulse whitespace-nowrap">
                                            NEW
                                          </span>
                                        )}
                                      </div>
                                    </button>
                                  )
                                })}
                              </div>
                            </>
                          )}
                        </CardContent>
                      </Card>
                    )
                  })}
                </div>

                {/* Reservation Details Dialog */}
                <Dialog open={!!selectedReservation} onOpenChange={() => setSelectedReservation(null)}>
                  {selectedReservation && (
                    <DialogContent className="gap-0 sm:max-w-[750px] max-h-[90vh] overflow-y-auto bg-gradient-to-br from-red-50 to-rose-50">
                      <DialogHeader className="bg-gradient-to-r from-[#dc143c] to-[#b91c1c] text-white p-4 -m-6 mb-4 rounded-t-lg">
                        <DialogTitle className="text-xl font-bold flex items-center gap-2">
                          <span>Reservation Details</span>
                          {selectedReservation.is_walkin && (
                            <Badge className="bg-purple-500 hover:bg-purple-600">
                              <Users className="w-3 h-3 mr-1" />
                              Walk-in
                            </Badge>
                          )}
                        </DialogTitle>
                        <DialogDescription className="text-rose-100">
                          Complete information for this reservation
                        </DialogDescription>
                      </DialogHeader>
                      <div className="space-y-6">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                          <div className="space-y-3 bg-white/60 backdrop-blur-sm p-4 rounded-lg shadow-sm border border-red-100">
                            <div>
                              <Label className="text-xs sm:text-sm font-semibold text-gray-600">Name</Label>
                              <p className="text-base sm:text-lg font-medium text-gray-800">
                                {selectedReservation.name}
                              </p>
                            </div>
                            <div>
                              <Label className="text-xs sm:text-sm font-semibold text-gray-600">Email</Label>
                              <p className="text-sm sm:text-base text-gray-700 break-all">
                                {selectedReservation.email || "N/A"}
                              </p>
                            </div>
                            <div>
                              <Label className="text-xs sm:text-sm font-semibold text-gray-600">Phone</Label>
                              <p className="text-sm sm:text-base text-gray-700">{selectedReservation.phone || "N/A"}</p>
                            </div>
                          </div>

                          <div className="space-y-3 bg-white/60 backdrop-blur-sm p-4 rounded-lg shadow-sm border border-red-100">
                            <div className="grid grid-cols-2 gap-3 sm:gap-4">
                              <div>
                                <Label className="text-xs sm:text-sm font-semibold text-gray-600">Date</Label>
                                <p className="text-sm sm:text-base text-gray-800">
                                  {formatDate(selectedReservation.date)}
                                </p>
                              </div>
                              <div>
                                <Label className="text-xs sm:text-sm font-semibold text-gray-600">Time</Label>
                                <p className="text-sm sm:text-base text-gray-800">
                                  {formatTime(selectedReservation.time)}
                                </p>
                              </div>
                            </div>
                            <div>
                              <Label className="text-xs sm:text-sm font-semibold text-gray-600">Guests</Label>
                              <p className="text-sm sm:text-base text-gray-800">
                                {selectedReservation.guests} {selectedReservation.guests > 1 ? "people" : "person"}
                              </p>
                            </div>
                            <div>
                              <Label className="text-xs sm:text-sm font-semibold text-gray-600">Status</Label>
                              <div className="mt-1">{getStatusBadge(selectedReservation.status)}</div>
                            </div>
                          </div>
                        </div>

                        {selectedReservation.special_requests && (
                          <div className="bg-white/60 backdrop-blur-sm p-4 rounded-lg shadow-sm border border-red-100">
                            <Label className="text-xs sm:text-sm font-semibold text-gray-600 block mb-2">
                              Special Requests
                            </Label>
                            <p className="text-sm sm:text-base text-gray-700 whitespace-pre-wrap">
                              {selectedReservation.special_requests}
                            </p>
                          </div>
                        )}

                        {selectedReservation.status === "pending" && (
                          <div className="flex flex-col sm:flex-row gap-3 bg-blue-50 p-4 rounded-lg border border-blue-200">
                            <Button
                              onClick={handleConfirmReservation}
                              disabled={sendingEmail}
                              className="flex-1 bg-green-500 hover:bg-green-600 text-white"
                            >
                              {sendingEmail ? (
                                <>
                                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                                  Sending...
                                </>
                              ) : (
                                <>
                                  <CheckCircle className="w-4 h-4 mr-2" />
                                  Confirm & Email
                                </>
                              )}
                            </Button>
                            <Button
                              onClick={openDeclineDialog}
                              disabled={sendingEmail}
                              variant="outline"
                              className="flex-1 border-red-300 text-red-600 hover:bg-red-50 bg-transparent"
                            >
                              <ThumbsDown className="w-4 h-4 mr-2" />
                              Decline & Email
                            </Button>
                          </div>
                        )}

                        <div className="flex flex-col sm:flex-row justify-end gap-3">
                          <Button
                            variant="outline"
                            onClick={() => setSelectedReservation(null)}
                            className="border-gray-300 text-gray-700 hover:bg-gray-100"
                          >
                            Close
                          </Button>
                          <Button
                            variant="destructive"
                            onClick={() => openDeleteDialog(selectedReservation.id)}
                            className="bg-red-500 hover:bg-red-600 text-white"
                          >
                            Delete Reservation
                          </Button>
                        </div>
                      </div>
                    </DialogContent>
                  )}
                </Dialog>

                {/* Decline Reservation Dialog */}
                <Dialog open={declineDialogOpen} onOpenChange={setDeclineDialogOpen}>
                  <DialogContent className="sm:max-w-[500px] bg-gradient-to-br from-red-50 to-rose-50">
                    <DialogHeader className="bg-gradient-to-r from-red-500 to-red-600 text-white p-4 -m-6 mb-4 rounded-t-lg">
                      <DialogTitle className="text-xl font-bold flex items-center gap-2">
                        <ThumbsDown className="w-5 h-5" />
                        Decline Reservation
                      </DialogTitle>
                      <DialogDescription className="text-rose-100">
                        Provide a reason for declining this reservation
                      </DialogDescription>
                    </DialogHeader>
                    <div className="space-y-4">
                      <div>
                        <Label htmlFor="decline-reason" className="text-gray-700 font-medium">
                          Reason for Declining <span className="text-xs text-gray-500">(optional)</span>
                        </Label>
                        <Textarea
                          id="decline-reason"
                          placeholder="e.g., Fully booked, Kitchen closed for maintenance, etc."
                          value={declineReason}
                          onChange={(e) => setDeclineReason(e.target.value)}
                          className="mt-2 border-red-200 focus:border-red-400 focus:ring-red-400"
                          rows={4}
                        />
                        <p className="text-xs text-gray-500 mt-2">
                          This reason will be included in the email sent to the customer.
                        </p>
                      </div>
                    </div>
                    <DialogFooter className="gap-2">
                      <Button
                        variant="outline"
                        onClick={() => {
                          setDeclineDialogOpen(false)
                          setDeclineReason("")
                        }}
                        disabled={sendingEmail}
                        className="flex-1 sm:flex-none"
                      >
                        Cancel
                      </Button>
                      <Button
                        onClick={handleDeclineReservation}
                        disabled={sendingEmail}
                        className="flex-1 sm:flex-none bg-red-500 hover:bg-red-600 text-white"
                      >
                        {sendingEmail ? (
                          <>
                            <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                            Sending...
                          </>
                        ) : (
                          <>
                            <Mail className="w-4 h-4 mr-2" />
                            Decline & Send Email
                          </>
                        )}
                      </Button>
                    </DialogFooter>
                  </DialogContent>
                </Dialog>

                {/* Create Reservation Dialog */}
                <Dialog open={isAddingReservation} onOpenChange={setIsAddingReservation}>
                  <DialogContent className="sm:max-w-[600px] max-h-[90vh] overflow-y-auto bg-gradient-to-br from-red-50 to-rose-50">
                    <DialogHeader className="bg-gradient-to-r from-[#dc143c] to-[#b91c1c] text-white p-6 -m-6 mb-4 rounded-t-lg">
                      <DialogTitle className="text-xl font-bold flex items-center gap-2">
                        <Users className="w-5 h-5" />
                        Add Walk-in Customer
                      </DialogTitle>
                      <DialogDescription className="text-rose-100">
                        Record details for walk-in customers.
                      </DialogDescription>
                    </DialogHeader>
                    <div className="space-y-3 sm:space-y-4">
                      <div className="flex items-center space-x-2 bg-purple-50 border border-purple-200 rounded-lg p-3">
                        <Checkbox
                          id="is_walkin"
                          checked={formData.is_walkin}
                          onCheckedChange={(checked) => setFormData({ ...formData, is_walkin: checked as boolean })}
                        />
                        <label
                          htmlFor="is_walkin"
                          className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70 flex items-center gap-2"
                        >
                          <Users className="w-4 h-4 text-purple-600" />
                          <span>Walk-in Customer (no prior reservation)</span>
                        </label>
                      </div>

                      <div>
                        <Label htmlFor="name" className="text-gray-700 font-medium">
                          Name
                        </Label>
                        <Input
                          placeholder="Customer Name"
                          value={formData.name}
                          onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                          className="mt-1 border-red-200 focus:border-red-400 focus:ring-red-400"
                        />
                      </div>
                      <div>
                        <Label htmlFor="email" className="text-gray-700 font-medium">
                          Email {formData.is_walkin && <span className="text-xs text-gray-500">(optional)</span>}
                        </Label>
                        <Input
                          type="email"
                          placeholder="Email"
                          value={formData.email}
                          onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                          className="mt-1 border-red-200 focus:border-red-400 focus:ring-red-400"
                        />
                      </div>
                      <div>
                        <Label htmlFor="phone" className="text-gray-700 font-medium">
                          Phone {formData.is_walkin && <span className="text-xs text-gray-500">(optional)</span>}
                        </Label>
                        <Input
                          placeholder="Phone"
                          value={formData.phone}
                          onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                          className="mt-1 border-red-200 focus:border-red-400 focus:ring-red-400"
                        />
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
                        <div>
                          <Label htmlFor="date" className="text-gray-700 font-medium">
                            Date
                          </Label>
                          <Input
                            type="date"
                            value={formData.date}
                            onChange={(e) => setFormData({ ...formData, date: e.target.value })}
                            className="mt-1 border-red-200 focus:border-red-400 focus:ring-red-400"
                          />
                        </div>
                        <div>
                          <Label htmlFor="time" className="text-gray-700 font-medium">
                            Time
                          </Label>
                          <Input
                            type="time"
                            value={formData.time}
                            onChange={(e) => setFormData({ ...formData, time: e.target.value })}
                            className="mt-1 border-red-200 focus:border-red-400 focus:ring-red-400"
                          />
                        </div>
                      </div>
                      <div>
                        <Label htmlFor="guests" className="text-gray-700 font-medium">
                          Number of Guests
                        </Label>
                        <Input
                          type="number"
                          placeholder="Number of Guests"
                          min="1"
                          max="20"
                          value={formData.guests}
                          onChange={(e) => setFormData({ ...formData, guests: Number.parseInt(e.target.value) || 1 })}
                          className="mt-1 border-red-200 focus:border-red-400 focus:ring-red-400"
                        />
                      </div>
                      <div>
                        <Label htmlFor="special_requests" className="text-gray-700 font-medium">
                          Special Requests (Optional)
                        </Label>
                        <Textarea
                          placeholder="Any special requests or notes..."
                          value={formData.special_requests}
                          onChange={(e) => setFormData({ ...formData, special_requests: e.target.value })}
                          className="mt-1 border-red-200 focus:border-red-400 focus:ring-red-400"
                          rows={3}
                        />
                      </div>
                      <div>
                        <Label htmlFor="status" className="text-gray-700 font-medium">
                          Status
                        </Label>
                        <Select
                          value={formData.status}
                          onValueChange={(value: ReservationStatus) => setFormData({ ...formData, status: value })}
                        >
                          <SelectTrigger className="mt-1 border-red-200 focus:border-red-400 focus:ring-red-400">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="pending">Pending</SelectItem>
                            <SelectItem value="confirmed">Confirmed</SelectItem>
                            <SelectItem value="cancelled">Cancelled</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                      <DialogFooter className="gap-2">
                        <Button
                          type="button"
                          variant="outline"
                          onClick={() => {
                            setIsAddingReservation(false)
                            setFormData({
                              name: "",
                              email: "",
                              phone: "",
                              date: "",
                              time: "",
                              guests: 1,
                              special_requests: "",
                              status: "confirmed",
                              is_walkin: true,
                            })
                          }}
                          className="flex-1 sm:flex-none border-red-300 text-red-600 hover:bg-red-50"
                        >
                          Cancel
                        </Button>
                        <Button
                          onClick={handleCreateReservation}
                          className="flex-1 sm:flex-none bg-gradient-to-r from-[#dc143c] to-[#b91c1c] hover:from-[#b91c1c] hover:to-[#991b1b] text-white font-semibold shadow-lg"
                        >
                          {formData.is_walkin ? "Add Walk-in" : "Create Reservation"}
                        </Button>
                      </DialogFooter>
                    </div>
                  </DialogContent>
                </Dialog>

                {/* Delete Confirmation Dialog */}
                <Dialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
                  <DialogContent className="max-w-[95vw] sm:max-w-md">
                    <DialogHeader>
                      <DialogTitle>Delete Reservation</DialogTitle>
                      <DialogDescription>
                        Are you sure you want to delete this reservation? This action cannot be undone.
                      </DialogDescription>
                    </DialogHeader>
                    <DialogFooter className="flex-col sm:flex-row gap-2">
                      <Button
                        variant="outline"
                        onClick={() => {
                          setDeleteDialogOpen(false)
                          setReservationToDelete(null)
                        }}
                        className="w-full sm:w-auto"
                      >
                        Cancel
                      </Button>
                      <Button
                        variant="destructive"
                        onClick={() => reservationToDelete && handleDelete(reservationToDelete)}
                        className="w-full sm:w-auto"
                      >
                        Delete
                      </Button>
                    </DialogFooter>
                  </DialogContent>
                </Dialog>
              </div>
            </div>
          </main>
        </div>
      </div>
      <Toaster />
    </SidebarProvider>
  )
}
