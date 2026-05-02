"use client"

import * as React from "react"
import { cn } from "@/lib/utils"

export interface DateInputSegmentedProps
  extends Omit<React.InputHTMLAttributes<HTMLInputElement>, "value" | "onChange"> {
  value?: string
  onChange?: (value: string) => void
}

const DateInputSegmented = React.forwardRef<HTMLInputElement, DateInputSegmentedProps>(
  ({ className, value, onChange, disabled, id, ...props }, ref) => {
    const [year, setYear] = React.useState("")
    const [month, setMonth] = React.useState("")
    const [day, setDay] = React.useState("")

    const yearRef = React.useRef<HTMLInputElement>(null)
    const monthRef = React.useRef<HTMLInputElement>(null)
    const dayRef = React.useRef<HTMLInputElement>(null)
    const hiddenInputRef = React.useRef<HTMLInputElement>(null)
    const lastSentValueRef = React.useRef("")

    // Sync ref with year input for focusing
    React.useImperativeHandle(ref, () => yearRef.current!)

    // Sync internal state with value prop (YYYY-MM-DD)
    React.useEffect(() => {
      if (value === lastSentValueRef.current) return;
      
      if (value) {
        const parts = value.split("-")
        setYear(parts[0] || "")
        setMonth(parts[1] || "")
        setDay(parts[2] || "")
      } else {
        setYear("")
        setMonth("")
        setDay("")
      }
    }, [value])

    const updateValue = (y: string, m: string, d: string) => {
      // For a valid DATE string in DB, we need YYYY-MM-DD
      // If any part is missing or invalid, we treat it as incomplete and emit an empty string 
      // to avoid backend errors (e.g., '1990-12-00' is out of range for Postgres DATE)
      const isComplete = y.length === 4 && m.length > 0 && d.length > 0;
      
      let formattedDate = ""
      if (isComplete) {
        const monthVal = parseInt(m)
        const dayVal = parseInt(d)
        // Basic validation before formatting
        if (monthVal >= 1 && monthVal <= 12 && dayVal >= 1 && dayVal <= 31) {
          formattedDate = `${y.padStart(4, "0")}-${m.padStart(2, "0")}-${d.padStart(2, "0")}`
        }
      } else if (!y && !m && !d) {
        formattedDate = ""
      } else {
        // Partial date, emit empty string to avoid backend errors
        formattedDate = ""
      }
      
      if (formattedDate === lastSentValueRef.current) return
      lastSentValueRef.current = formattedDate
      
      // Update internal hidden input and trigger change
      if (hiddenInputRef.current) {
        const nativeInputValueSetter = Object.getOwnPropertyDescriptor(
          window.HTMLInputElement.prototype,
          "value"
        )?.set
        nativeInputValueSetter?.call(hiddenInputRef.current, formattedDate)

        const event = new Event("change", { bubbles: true })
        hiddenInputRef.current.dispatchEvent(event)
      }

      if (onChange) {
        const pseudoEvent = {
          target: {
            name: props.name,
            value: formattedDate,
          },
          currentTarget: {
            name: props.name,
            value: formattedDate,
          }
        }
        onChange(pseudoEvent as any)
      }
    }

    const handleYearChange = (e: React.ChangeEvent<HTMLInputElement>) => {
      const rawVal = e.target.value.replace(/\D/g, "")
      let val = rawVal.slice(0, 4)
      
      if (val.length === 4) {
        const y = parseInt(val)
        if (y < 1900) val = "1900"
        if (y > 2100) val = "2100"
        
        setYear(val)
        monthRef.current?.focus()
        if (rawVal.length > 4) {
          const nextVal = rawVal.slice(4, 6)
          setMonth(nextVal)
          if (nextVal.length === 2) {
            dayRef.current?.focus()
          }
          updateValue(val, nextVal, day)
          return
        }
      } else {
        setYear(val)
      }
      updateValue(val, month, day)
    }

    const handleYearBlur = (e: React.FocusEvent<HTMLInputElement>) => {
      const val = e.target.value.replace(/\D/g, "")
      if (val && val.length > 0) {
        let y = parseInt(val)
        if (y < 1900) y = 1900
        if (y > 2100) y = 2100
        const finalVal = y.toString()
        setYear(finalVal)
        updateValue(finalVal, month, day)
      }
    }

    const handleMonthBlur = (e: React.FocusEvent<HTMLInputElement>) => {
      const val = e.target.value.replace(/\D/g, "")
      if (val && val.length > 0) {
        let m = parseInt(val)
        if (m < 1) m = 1
        if (m > 12) m = 12
        const finalVal = m.toString().padStart(2, "0")
        setMonth(finalVal)
        updateValue(year, finalVal, day)
      }
    }

    const handleDayBlur = (e: React.FocusEvent<HTMLInputElement>) => {
      const val = e.target.value.replace(/\D/g, "")
      if (val && val.length > 0) {
        let d = parseInt(val)
        if (d < 1) d = 1
        if (d > 31) d = 31
        const finalVal = d.toString().padStart(2, "0")
        setDay(finalVal)
        updateValue(year, month, finalVal)
      }
    }

    const handleMonthChange = (e: React.ChangeEvent<HTMLInputElement>) => {
      const rawVal = e.target.value.replace(/\D/g, "")
      let val = rawVal.slice(0, 2)
      if (val.length === 2) {
        const m = parseInt(val)
        if (m > 12) val = "12"
        if (m === 0) val = "01"
        dayRef.current?.focus()
        if (rawVal.length > 2) {
          const nextVal = rawVal.slice(2, 4)
          setDay(nextVal)
          updateValue(year, val, nextVal)
          return
        }
      }
      setMonth(val)
      updateValue(year, val, day)
    }

    const handleFocus = (e: React.FocusEvent<HTMLInputElement>) => {
      const len = e.target.value.length
      e.target.setSelectionRange(len, len)
    }

    const handleDayChange = (e: React.ChangeEvent<HTMLInputElement>) => {
      let val = e.target.value.replace(/\D/g, "").slice(0, 2)
      if (val.length === 2) {
        const d = parseInt(val)
        if (d > 31) val = "31"
        if (d === 0) val = "01"
      }
      setDay(val)
      updateValue(year, month, val)
    }

    const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>, segment: "year" | "month" | "day") => {
      if (e.key === "Backspace") {
        const input = e.currentTarget
        if (input.selectionStart === 0 && input.selectionEnd === 0) {
          if (segment === "month") {
            yearRef.current?.focus()
          } else if (segment === "day") {
            monthRef.current?.focus()
          }
        }
      } else if (e.key === "ArrowRight") {
        const input = e.currentTarget
        if (input.selectionStart === input.value.length) {
          if (segment === "year") monthRef.current?.focus()
          else if (segment === "month") dayRef.current?.focus()
        }
      } else if (e.key === "ArrowLeft") {
        const input = e.currentTarget
        if (input.selectionStart === 0) {
          if (segment === "day") monthRef.current?.focus()
          else if (segment === "month") yearRef.current?.focus()
        }
      }
    }

    return (
      <div
        className={cn(
          "flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-base shadow-sm transition-colors disabled:cursor-not-allowed disabled:opacity-50 md:text-sm items-center",
          disabled && "opacity-50 cursor-not-allowed",
          className
        )}
      >
        <input
          id={id}
          ref={yearRef}
          type="text"
          inputMode="numeric"
          placeholder="年"
          value={year}
          onChange={handleYearChange}
          onFocus={handleFocus}
          onBlur={handleYearBlur}
          onKeyDown={(e) => handleKeyDown(e, "year")}
          disabled={disabled}
          className="w-12 bg-transparent outline-none border-none ring-0 focus:ring-0 text-center"
        />
        <span className="text-muted-foreground mx-0.5">/</span>
        <input
          ref={monthRef}
          type="text"
          inputMode="numeric"
          placeholder="月"
          value={month}
          onChange={handleMonthChange}
          onFocus={handleFocus}
          onBlur={handleMonthBlur}
          onKeyDown={(e) => handleKeyDown(e, "month")}
          disabled={disabled}
          className="w-8 bg-transparent outline-none border-none ring-0 focus:ring-0 text-center"
        />
        <span className="text-muted-foreground mx-0.5">/</span>
        <input
          ref={dayRef}
          type="text"
          inputMode="numeric"
          placeholder="日"
          value={day}
          onChange={handleDayChange}
          onFocus={handleFocus}
          onBlur={handleDayBlur}
          onKeyDown={(e) => handleKeyDown(e, "day")}
          disabled={disabled}
          className="w-8 bg-transparent outline-none border-none ring-0 focus:ring-0 text-center"
        />
        <input
          type="hidden"
          ref={hiddenInputRef}
          value={value || ""}
          {...props}
        />
      </div>
    )
  }
)
DateInputSegmented.displayName = "DateInputSegmented"

export { DateInputSegmented }
