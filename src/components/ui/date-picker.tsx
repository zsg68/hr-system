import * as React from "react"
import { format } from "date-fns"
import { Calendar as CalendarIcon } from "lucide-react"
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { Calendar } from "@/components/ui/calendar"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover"
import { formatDateToDisplay, parseDateFromDisplay } from "@/utils/dateFormat"

interface DatePickerProps {
  value?: string | null
  onChange?: (value: string) => void
  placeholder?: string
  className?: string
  formatStr?: 'xxxx.xx' | 'xxxx/x/x' | 'xxxx.xx.xx' | 'xxxx'
  disabled?: boolean
  startMonth?: Date
  endMonth?: Date
}

export function DatePicker({
  value,
  onChange,
  placeholder = "选择日期",
  className,
  formatStr = 'xxxx.xx',
  disabled = false,
  startMonth,
  endMonth
}: DatePickerProps) {
  // Convert string value to Date object for Calendar
  const date = React.useMemo(() => {
    if (!value) return undefined
    const parsed = parseDateFromDisplay(value)
    if (!parsed) return undefined
    return new Date(parsed)
  }, [value])

  const [month, setMonth] = React.useState<Date>(date || new Date())
  const [open, setOpen] = React.useState(false)

  // Sync month when date changes externally
  React.useEffect(() => {
    if (date) {
      setMonth(date)
    }
  }, [date])

  const handleSelect = (selectedDate: Date | undefined) => {
    if (selectedDate && onChange) {
      // Convert Date object to string format required by the system
      const formatted = formatDateToDisplay(selectedDate, formatStr)
      onChange(formatted)
      setOpen(false)
    }
  }

  const handleTodayClick = (e: React.MouseEvent) => {
    e.preventDefault()
    e.stopPropagation()
    const today = new Date()
    handleSelect(today)
    setMonth(today)
  }

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          variant={"outline"}
          disabled={disabled}
          className={cn(
            "w-full justify-start text-left font-normal border-input hover:bg-accent hover:text-accent-foreground transition-colors",
            !value && "text-muted-foreground",
            className
          )}
        >
          <CalendarIcon className="mr-2 h-4 w-4 opacity-70" />
          {value ? value : <span>{placeholder}</span>}
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-auto p-0 shadow-lg border-border" align="start">
        <Calendar
          mode="single"
          selected={date}
          onSelect={handleSelect}
          month={month}
          onMonthChange={setMonth}
          initialFocus
          startMonth={startMonth}
          endMonth={endMonth}
          footer={
            <Button 
              variant="ghost" 
              size="sm" 
              className="text-primary hover:text-primary/80 font-medium px-2 h-8"
              onClick={handleTodayClick}
            >
              今天
            </Button>
          }
        />
      </PopoverContent>
    </Popover>
  )
}
