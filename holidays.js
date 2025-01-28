class HolidayCalendar {
    constructor() {
        this.staticHolidays = {
            "01-01": "Nyårsdagen",
            "01-06": "Trettondedag jul",
            "05-01": "Första maj",
            "06-06": "Nationaldagen",
            "12-24": "Julafton",
            "12-25": "Juldagen",
            "12-26": "Annandag jul",
            "12-31": "Nyårsafton"
        };
        this.movableHolidaysCache = new Map();
    }

    calculateEaster(year) {
        const a = year % 19;
        const b = Math.floor(year / 100);
        const c = year % 100;
        const d = Math.floor(b / 4);
        const e = b % 4;
        const f = Math.floor((b + 8) / 25);
        const g = Math.floor((b - f + 1) / 3);
        const h = (19 * a + b - d - g + 15) % 30;
        const i = Math.floor(c / 4);
        const k = c % 4;
        const l = (32 + 2 * e + 2 * i - h - k) % 7;
        const m = Math.floor((a + 11 * h + 22 * l) / 451);
        const month = Math.floor((h + l - 7 * m + 114) / 31);
        const day = ((h + l - 7 * m + 114) % 31) + 1;

        return new Date(year, month - 1, day);
    }

    calculateMidsummer(year) {
        const june19 = new Date(year, 5, 19);
        const dayOfWeek = june19.getDay();
        const daysUntilFriday = (5 - dayOfWeek + 7) % 7;
        return new Date(year, 5, 19 + daysUntilFriday);
    }

    calculateMovableHolidays(year) {
        try {
            const holidays = new Map();
            const easter = this.calculateEaster(year);
            const midsummer = this.calculateMidsummer(year);

            // Påskhelgen
            holidays.set(this.formatDate(this.addDays(easter, -2)), "Långfredag");
            holidays.set(this.formatDate(this.addDays(easter, -1)), "Påskafton");
            holidays.set(this.formatDate(easter), "Påskdagen");
            holidays.set(this.formatDate(this.addDays(easter, 1)), "Annandag påsk");
            
            // Kristi himmelsfärd (40 dagar efter påsk minus en dag)
            holidays.set(this.formatDate(this.addDays(easter, 39)), "Kristi himmelsfärdsdag");
            
            // Midsommar
            holidays.set(this.formatDate(midsummer), "Midsommarafton");
            holidays.set(this.formatDate(this.addDays(midsummer, 1)), "Midsommardagen");

            return holidays;
        } catch (error) {
            console.error("[HolidayCalendar] Error calculating movable holidays:", error);
            return new Map();
        }
    }

    addDays(date, days) {
        const result = new Date(date);
        result.setDate(date.getDate() + days);
        return result;
    }

    formatDate(date) {
        try {
            return date.toISOString().split('T')[0];
        } catch (error) {
            console.error("[HolidayCalendar] Date formatting error:", error);
            return "";
        }
    }

    formatDateMD(date) {
        try {
            const month = (date.getMonth() + 1).toString().padStart(2, '0');
            const day = date.getDate().toString().padStart(2, '0');
            return `${month}-${day}`;
        } catch (error) {
            console.error("[HolidayCalendar] MD date formatting error:", error);
            return "";
        }
    }

    getMovableHolidaysForYear(year) {
        try {
            if (!this.movableHolidaysCache.has(year)) {
                this.movableHolidaysCache.set(year, this.calculateMovableHolidays(year));
            }
            return this.movableHolidaysCache.get(year);
        } catch (error) {
            console.error("[HolidayCalendar] Error getting movable holidays:", error);
            return new Map();
        }
    }

    getScheduleType(date) {
        try {
            const dateStr = this.formatDate(date);
            const mmdd = this.formatDateMD(date);
            const year = date.getFullYear();

            // Kolla statiska helgdagar
            if (this.staticHolidays[mmdd]) {
                return 'weekend';
            }

            // Kolla rörliga helgdagar
            const movableHolidays = this.getMovableHolidaysForYear(year);
            if (movableHolidays.has(dateStr)) {
                return 'weekend';
            }

            // Kolla vanliga helger
            const dayOfWeek = date.getDay();
            if (dayOfWeek === 0 || dayOfWeek === 6) {
                return 'weekend';
            }

            return 'weekday';
        } catch (error) {
            console.error("[HolidayCalendar] Error determining schedule type:", error);
            return 'weekday';
        }
    }
}

if (typeof module !== 'undefined') {
    module.exports = HolidayCalendar;
}