"use client"
import { Home, Package, Megaphone, Users, ShoppingCart, LogOut, ChevronDown, TrendingUp, ChefHat, Download, Calendar, X, Bell } from 'lucide-react'
import { useState, useEffect, useCallback, useRef } from "react"

import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarMenuSub,
  SidebarMenuSubButton,
  SidebarMenuSubItem,
} from "@/components/ui/sidebar"
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible"
import { Button } from "@/components/ui/button"
import Link from "next/link"
import { usePathname, useRouter } from 'next/navigation'
import { useSidebar } from "@/components/ui/sidebar"

const items = [
  {
    title: "Dashboard",
    url: "/admin/dashboard",
    icon: Home,
    color: "text-orange-600",
    bgColor: "hover:bg-gradient-to-r hover:from-orange-50 hover:to-red-50",
  },
  {
    title: "Notifications",
    icon: Bell,
    color: "text-orange-600",
    bgColor: "hover:bg-gradient-to-r hover:from-orange-50 hover:to-red-50",
    isNotificationButton: true,
  },
  {
    title: "Products",
    url: "/admin/product",
    icon: Package,
    color: "text-red-600",
    bgColor: "hover:bg-gradient-to-r hover:from-orange-50 hover:to-red-50",
    countKey: "products",
  },
  // {
  //   title: "Orders",
  //   url: "/admin/order",
  //   icon: ShoppingCart,
  //   color: "text-orange-600",
  //   bgColor: "hover:bg-gradient-to-r hover:from-orange-50 hover:to-red-50",
  //   countKey: "orders",
  // },
  {
    title: "Reservations",
    url: "/admin/reservations",
    icon: Calendar,
    color: "text-orange-600",
    bgColor: "hover:bg-gradient-to-r hover:from-orange-50 hover:to-red-50",
    countKey: "reservations",
  },
  {
    title: "Event Booking",
    url: "/admin/events",
    icon: ChefHat,
    color: "text-orange-600",
    bgColor: "hover:bg-gradient-to-r hover:from-orange-50 hover:to-red-50",
    countKey: "events",
  },
  {
    title: "Users",
    url: "/admin/users",
    icon: Users,
    color: "text-red-600",
    bgColor: "hover:bg-gradient-to-r hover:from-orange-50 hover:to-red-50",
    countKey: "users",
  },
  {
    title: "Content Management",
    icon: Megaphone,
    color: "text-orange-600",
    bgColor: "hover:bg-gradient-to-r hover:from-orange-50 hover:to-red-50",
    items: [
      {
        title: "Announcements",
        url: "/admin/announcements",
        countKey: "announcements",
      },
      {
        title: "Blog Posts",
        url: "/admin/blog",
        countKey: "blogs",
      },
      {
        title: "Chefs",
        url: "/admin/chefs",
        countKey: "chefs",
      },
      {
        title: "Testimonials",
        url: "/admin/testimonials",
        countKey: "testimonials",
      },
      {
        title: "Inquiries",
        url: "/admin/contact",
        countKey: "inquiries",
      },
    ],
  },
]

interface Notification {
  id: string
  title: string
  message: string
  url: string
  icon: any
  color: string
  timestamp: string
}

export function AppSidebar() {
  const pathname = usePathname()
  const router = useRouter()
  const { setOpenMobile, isMobile, toggleSidebar } = useSidebar()
  const [deferredPrompt, setDeferredPrompt] = useState<any>(null)
  const [showInstallButton, setShowInstallButton] = useState(false)
  const [counts, setCounts] = useState<Record<string, number>>({})
  const [notifications, setNotifications] = useState<Notification[]>([])
  const [showNotifications, setShowNotifications] = useState(false)
  const fetchIntervalRef = useRef<NodeJS.Timeout | null>(null)
  const isFetchingRef = useRef(false)

  useEffect(() => {
    const handleBeforeInstallPrompt = (e: Event) => {
      e.preventDefault()
      setDeferredPrompt(e)
      setShowInstallButton(true)
    }

    const handleAppInstalled = () => {
      setShowInstallButton(false)
      setDeferredPrompt(null)
    }

    window.addEventListener("beforeinstallprompt", handleBeforeInstallPrompt)
    window.addEventListener("appinstalled", handleAppInstalled)

    return () => {
      window.removeEventListener("beforeinstallprompt", handleBeforeInstallPrompt)
      window.removeEventListener("appinstalled", handleAppInstalled)
    }
  }, [])

  const getAuthHeaders = useCallback(() => {
    const token = localStorage.getItem('auth_token')
    const headers: Record<string, string> = {
      "Content-Type": "application/json",
    }
    if (token) {
      headers["Authorization"] = `Bearer ${token}`
    }
    return headers
  }, [])

  const getLastViewedTimestamps = useCallback((): Record<string, string> => {
    const stored = localStorage.getItem('page_last_viewed')
    return stored ? JSON.parse(stored) : {}
  }, [])

  const markPageAsViewed = useCallback((url: string) => {
    const timestamps = getLastViewedTimestamps()
    timestamps[url] = new Date().toISOString()
    localStorage.setItem('page_last_viewed', JSON.stringify(timestamps))
  }, [getLastViewedTimestamps])

  const fetchCounts = useCallback(async () => {
    if (isFetchingRef.current) return
    
    isFetchingRef.current = true
    
    try {
      const headers = getAuthHeaders()
      const lastViewed = getLastViewedTimestamps()
      
      const [reservationsRes, ordersRes, inquiriesRes, eventsRes] = await Promise.all([
        fetch("/api/reservations", { headers }).then(r => r.json()).catch(() => ({ data: [] })),
        fetch("/api/orders", { headers }).then(r => r.json()).catch(() => ({ data: [] })),
        fetch("/api/contact", { headers }).then(r => r.json()).catch(() => ({ data: [] })),
        fetch("/api/events", { headers }).then(r => r.json()).catch(() => ({ data: [] })),
      ])

      const newCounts: Record<string, number> = {}
      const newNotifications: Notification[] = []

      // Process reservations
      if (reservationsRes.data && Array.isArray(reservationsRes.data)) {
        const lastViewedTime = lastViewed["/admin/reservations"] 
          ? new Date(lastViewed["/admin/reservations"]).getTime() 
          : 0
        
        const newReservations = reservationsRes.data.filter((r: any) => {
          const createdAt = new Date(r.created_at).getTime()
          return createdAt > lastViewedTime
        })
        
        newCounts.reservations = newReservations.length
        
        newReservations.forEach((r: any) => {
          // Format the date properly to avoid invalid date errors
          let reservationDateStr = "Unknown date"
          try {
            if (r.date) {
              const dateObj = new Date(r.date)
              if (!isNaN(dateObj.getTime())) {
                reservationDateStr = dateObj.toLocaleDateString()
              }
            }
          } catch (e) {
            console.error("Error parsing reservation date:", r.date)
          }
          
          newNotifications.push({
            id: `reservation-${r.id}`,
            title: "New Reservation",
            message: `${r.name} - Table for ${r.guests || 0} on ${reservationDateStr}`,
            url: "/admin/reservations",
            icon: Calendar,
            color: "text-orange-600",
            timestamp: r.created_at,
          })
        })
      }


      // Sort notifications by timestamp (newest first)
      newNotifications.sort((a, b) => 
        new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
      )

      setCounts(newCounts)
      setNotifications(newNotifications)
    } catch (error) {
      console.error("Error fetching counts:", error)
    } finally {
      isFetchingRef.current = false
    }
  }, [getAuthHeaders, getLastViewedTimestamps])

  useEffect(() => {
    fetchCounts()
    
    fetchIntervalRef.current = setInterval(() => {
      fetchCounts()
    }, 5000)
    
    return () => {
      if (fetchIntervalRef.current) {
        clearInterval(fetchIntervalRef.current)
      }
    }
  }, [fetchCounts])

  useEffect(() => {
    markPageAsViewed(pathname)
    setTimeout(() => {
      fetchCounts()
    }, 100)
  }, [pathname, markPageAsViewed, fetchCounts])

  useEffect(() => {
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        fetchCounts()
      }
    }

    document.addEventListener('visibilitychange', handleVisibilityChange)
    
    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange)
    }
  }, [fetchCounts])

  const handleInstallApp = async () => {
    if (!deferredPrompt) return

    deferredPrompt.prompt()
    const { outcome } = await deferredPrompt.userChoice

    if (outcome === "accepted") {
      setShowInstallButton(false)
    }

    setDeferredPrompt(null)
  }

  const handleLogout = () => {
    if (fetchIntervalRef.current) {
      clearInterval(fetchIntervalRef.current)
    }
    localStorage.removeItem("auth_token")
    localStorage.removeItem("user_data")
    router.push("/login")
  }

  const handleLinkClick = () => {
    setOpenMobile(false)
  }

  const handleCloseSidebar = () => {
    if (isMobile) {
      setOpenMobile(false)
    } else {
      toggleSidebar()
    }
  }

  const handleNotificationClick = (url: string) => {
    router.push(url)
    setShowNotifications(false)
    setOpenMobile(false)
  }

  const totalNotifications = notifications.length

  const renderBadge = (count: number | undefined) => {
    if (!count || count === 0) return null
    
    return (
      <span className="ml-auto flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-red-500 text-[10px] font-bold text-white animate-pulse">
        {count > 9 ? "9+" : count}
      </span>
    )
  }

  const formatTimestamp = (timestamp: string) => {
    try {
      const date = new Date(timestamp)
      
      // Check if date is valid
      if (isNaN(date.getTime())) {
        return "Recently"
      }
      
      const now = new Date()
      const diffMs = now.getTime() - date.getTime()
      const diffMins = Math.floor(diffMs / 60000)
      const diffHours = Math.floor(diffMs / 3600000)
      const diffDays = Math.floor(diffMs / 86400000)

      if (diffMins < 1) return "Just now"
      if (diffMins < 60) return `${diffMins}m ago`
      if (diffHours < 24) return `${diffHours}h ago`
      if (diffDays < 7) return `${diffDays}d ago`
      
      return date.toLocaleDateString('en-US', { 
        month: 'short', 
        day: 'numeric',
        year: date.getFullYear() !== now.getFullYear() ? 'numeric' : undefined
      })
    } catch (error) {
      console.error("Error formatting timestamp:", timestamp, error)
      return "Recently"
    }
  }

  return (
    <Sidebar className="border-r border-orange-100">
      <SidebarContent className="bg-gradient-to-b from-orange-50 via-red-50 to-orange-50">
        <SidebarGroup>
          {isMobile && (
            <div className="absolute top-3 right-3 z-50">
              <button
                onClick={handleCloseSidebar}
                className="p-2 hover:bg-orange-200 rounded-lg transition-colors active:bg-orange-300"
                aria-label="Close sidebar"
                type="button"
              >
                <X className="h-5 w-5 text-gray-700" />
              </button>
            </div>
          )}

          <div className="px-4 py-4 bg-gradient-to-r from-orange-500 to-red-600 text-white rounded-lg mx-3 mb-4 shadow-lg">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-white font-bold text-lg">Izakaya Admin</h2>
                <p className="text-orange-100 text-xs">Management Portal</p>
              </div>
            </div>
          </div>

          {showInstallButton && (
            <div className="px-3 mb-4">
              <Button
                onClick={handleInstallApp}
                className="w-full flex items-center justify-center space-x-2 bg-gradient-to-r from-orange-600 to-orange-700 text-white hover:from-orange-700 hover:to-orange-800 py-2 rounded-lg transition-all duration-300 text-sm font-semibold shadow-md hover:shadow-lg"
              >
                <Download className="h-4 w-4" />
                <span>Install App</span>
              </Button>
            </div>
          )}

          <SidebarGroupContent className="px-2">
            <SidebarMenu className="space-y-1">
              {items.map((item) => (
                <SidebarMenuItem key={item.title}>
                  {item.items ? (
                    <Collapsible defaultOpen={true} className="group/collapsible">
                      <CollapsibleTrigger asChild>
                        <SidebarMenuButton
                          className={`${item.bgColor} transition-all duration-200 rounded-lg mx-1 group hover:shadow-sm`}
                        >
                          <item.icon className={`h-5 w-5 ${item.color} group-hover:scale-110 transition-transform`} />
                          <span className="font-medium">{item.title}</span>
                          <ChevronDown className="ml-auto transition-transform group-data-[state=open]/collapsible:rotate-180 text-gray-400" />
                        </SidebarMenuButton>
                      </CollapsibleTrigger>
                      <CollapsibleContent>
                        <SidebarMenuSub className="ml-6 mt-1">
                          {item.items.map((subItem) => (
                            <SidebarMenuSubItem key={subItem.title}>
                              <SidebarMenuSubButton
                                asChild
                                isActive={pathname === subItem.url}
                                className="hover:bg-orange-100 rounded-md transition-colors"
                              >
                                <Link href={subItem.url} className="flex items-center gap-2" onClick={handleLinkClick}>
                                  <div className="w-2 h-2 bg-orange-500 rounded-full"></div>
                                  <span className="flex-1">{subItem.title}</span>
                                  {subItem.countKey && renderBadge(counts[subItem.countKey])}
                                </Link>
                              </SidebarMenuSubButton>
                            </SidebarMenuSubItem>
                          ))}
                        </SidebarMenuSub>
                      </CollapsibleContent>
                    </Collapsible>
                  ) : item.isNotificationButton ? (
                    <Collapsible open={showNotifications} onOpenChange={setShowNotifications} className="group/collapsible">
                      <CollapsibleTrigger asChild>
                        <SidebarMenuButton
                          className={`${item.bgColor} transition-all duration-200 rounded-lg mx-1 group hover:shadow-sm ${
                            showNotifications ? "bg-gradient-to-r from-orange-100 to-red-100" : ""
                          }`}
                        >
                          <item.icon className={`h-5 w-5 ${item.color} group-hover:scale-110 transition-transform`} />
                          <span className="font-medium">{item.title}</span>
                          {totalNotifications > 0 && (
                            <span className="ml-auto flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-red-500 text-[10px] font-bold text-white animate-pulse">
                              {totalNotifications > 9 ? "9+" : totalNotifications}
                            </span>
                          )}
                          <ChevronDown className="ml-2 transition-transform group-data-[state=open]/collapsible:rotate-180 text-gray-400" />
                        </SidebarMenuButton>
                      </CollapsibleTrigger>
                      <CollapsibleContent>
                        <SidebarMenuSub className="ml-6 mt-1">
                          {notifications.length === 0 ? (
                            <div className="py-4 px-3 text-center text-xs text-gray-500 bg-orange-50/50 rounded-md">
                              <Bell className="h-6 w-6 mx-auto mb-2 text-gray-400" />
                              <p>No new notifications</p>
                            </div>
                          ) : (
                            <>
                              {notifications.map((notification) => {
                                const Icon = notification.icon
                                return (
                                  <SidebarMenuSubItem key={notification.id}>
                                    <SidebarMenuSubButton
                                      onClick={() => handleNotificationClick(notification.url)}
                                      className="hover:bg-orange-100 rounded-md transition-colors cursor-pointer h-auto py-2"
                                    >
                                      <div className="flex items-start gap-2 w-full">
                                        <div className={`mt-0.5 flex-shrink-0 ${notification.color}`}>
                                          <Icon className="h-4 w-4" />
                                        </div>
                                        <div className="flex-1 min-w-0 overflow-hidden">
                                          <p className="font-semibold text-xs text-gray-900 leading-tight truncate">
                                            {notification.title}
                                          </p>
                                          <p className="text-[11px] text-gray-600 leading-tight mt-0.5 break-words line-clamp-2">
                                            {notification.message}
                                          </p>
                                          <p className="text-[10px] text-gray-400 mt-0.5 truncate">
                                            {formatTimestamp(notification.timestamp)}
                                          </p>
                                        </div>
                                      </div>
                                    </SidebarMenuSubButton>
                                  </SidebarMenuSubItem>
                                )
                              })}
                            </>
                          )}
                        </SidebarMenuSub>
                      </CollapsibleContent>
                    </Collapsible>
                  ) : (
                    <SidebarMenuButton
                      asChild
                      isActive={pathname === item.url}
                      className={`${item.bgColor} transition-all duration-200 rounded-lg mx-1 group hover:shadow-sm ${
                        pathname === item.url
                          ? "bg-gradient-to-r from-orange-100 to-red-100 border-l-4 border-orange-600"
                          : ""
                      }`}
                    >
                      <Link href={item.url || "#"} className="flex items-center gap-3" onClick={handleLinkClick}>
                        <item.icon className={`h-5 w-5 ${item.color} group-hover:scale-110 transition-transform`} />
                        <span className="font-medium flex-1">{item.title}</span>
                        {item.countKey && renderBadge(counts[item.countKey])}
                        {pathname === item.url && !counts[item.countKey || ""] && (
                          <TrendingUp className="ml-auto h-4 w-4 text-orange-600" />
                        )}
                      </Link>
                    </SidebarMenuButton>
                  )}
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>

      <SidebarFooter className="p-3 bg-gradient-to-r from-orange-50 to-red-50 border-t border-orange-200">
        <Button
          variant="ghost"
          className="w-full justify-start hover:bg-gradient-to-r hover:from-orange-100 hover:to-red-100 transition-all duration-300 rounded-lg group"
          onClick={handleLogout}
        >
          <LogOut className="h-4 w-4 mr-2 text-red-500 group-hover:scale-110 transition-transform" />
          <span className="font-medium">Logout</span>
        </Button>
      </SidebarFooter>
    </Sidebar>
  )
}
