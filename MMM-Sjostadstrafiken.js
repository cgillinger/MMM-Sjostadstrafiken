Module.register("MMM-Sjostadstrafiken", {
    requiresVersion: "2.0.0",
    
    defaults: {
        updateInterval: 30000,
        retryDelay: 5000,
        maxRetries: 3,
        preferredStop: "Lumabryggan",
        maxVisibleDepartures: 9,
        animateHighlights: true,
        debug: true
    },

    getScripts: function() {
        return [
            "moment.js",
            this.file("TimeManager.js")
        ];
    },

    getStyles: function() {
        return ["MMM-Sjostadstrafiken.css"];
    },

    start: function() {
        Log.info("[MMM-Sjostadstrafiken] Starting module");
        this.loaded = false;
        this.schedules = null;
        this.departures = null;
        this.lastUpdate = null;
        this.retryCount = 0;
        this.status = {
            hasSchedules: false,
            hasDepartures: false,
            error: null
        };

        setTimeout(() => {
            this.sendSocketNotification("INIT", this.config);
            this.scheduleUpdate();
        }, 2000);
    },

    scheduleUpdate: function() {
        if (this.updateTimer) {
            clearInterval(this.updateTimer);
        }
        
        this.updateTimer = setInterval(() => {
            this.updateDepartures();
        }, this.config.updateInterval);
        
        this.updateDepartures();
    },

    updateDepartures: function() {
        if (this.status.hasSchedules) {
            this.lastUpdate = new Date();
            this.sendSocketNotification("GET_DEPARTURES", {
                date: this.lastUpdate
            });
        } else if (this.retryCount < this.config.maxRetries) {
            this.retryCount++;
            Log.warn("[MMM-Sjostadstrafiken] Retrying schedule load, attempt " + this.retryCount);
            setTimeout(() => {
                this.sendSocketNotification("INIT", this.config);
            }, this.config.retryDelay);
        }
    },

    getDom: function() {
        const wrapper = document.createElement("div");
        wrapper.className = "MMM-Sjostadstrafiken";

        if (this.config.debug) {
            Log.debug("[MMM-Sjostadstrafiken] Current state:", {
                hasSchedules: this.status.hasSchedules,
                hasDepartures: this.status.hasDepartures,
                error: this.status.error,
                departuresCount: this.departures ? Object.keys(this.departures).length : 0
            });
        }

        if (this.status.error) {
            wrapper.innerHTML = `
                <div class="notification error">
                    ${this.status.error}
                </div>`;
            return wrapper;
        }

        if (!this.status.hasSchedules || !this.departures) {
            const message = this.retryCount > 0 ? 
                `Laddar tidtabeller... (Försök ${this.retryCount}/${this.config.maxRetries})` : 
                'Laddar tidtabeller...';
            wrapper.innerHTML = `<div class="notification">${message}</div>`;
            return wrapper;
        }

        const section = document.createElement("div");
        section.className = "timetable";
        
        section.innerHTML = `
            <div class="title-section">
                <span class="title">Sjöstadstrafiken</span>
                <div class="boat-icon"></div>
            </div>`;
        
        const container = document.createElement("div");
        container.className = "departures-container";

        if (this.departures && Object.keys(this.departures).length > 0) {
            const sortedStops = Object.entries(this.departures).sort((a, b) => {
                if (a[0] === "Barnängsbryggan") return -1;
                if (b[0] === "Barnängsbryggan") return 1;
                if (a[0] === this.config.preferredStop) return -1;
                if (b[0] === this.config.preferredStop) return 1;
                return 0;
            });

            sortedStops.forEach(([stop, times]) => {
                if (!times || !times.length) return;
                
                const row = document.createElement("div");
                row.className = `row ${stop === this.config.preferredStop ? 'highlight-stop' : ''}`;
                
                const stopElement = document.createElement("div");
                stopElement.className = "stop";
                stopElement.textContent = stop;
                
                const timesElement = document.createElement("div");
                timesElement.className = "times";
                
                times.slice(0, this.config.maxVisibleDepartures).forEach((dep, index) => {
                    const timeSpan = document.createElement("span");
                    timeSpan.textContent = dep.time;
                    
                    if (stop === this.config.preferredStop) {
                        const highlightClass = this.getHighlightClass(dep);
                        if (highlightClass && index === 0) timeSpan.classList.add(highlightClass);
                    }
                    
                    if (dep.tomorrow) {
                        timeSpan.classList.add("tomorrow-time");
                    }
                    
                    timesElement.appendChild(timeSpan);
                });
                
                row.appendChild(stopElement);
                row.appendChild(timesElement);
                container.appendChild(row);
            });
        } else {
            container.innerHTML = '<div class="notification">Inga avgångar tillgängliga</div>';
        }

        section.appendChild(container);
        wrapper.appendChild(section);
        
        return wrapper;
    },

    getHighlightClass: function(departure) {
        if (!window.TimeManager || departure.tomorrow) return '';
        
        const currentTime = window.TimeManager.getCurrentTime();
        const departureMinutes = window.TimeManager.parseTimeToMinutes(departure.time);
        const diff = departureMinutes - currentTime.totalMinutes;

        if (diff <= 10 && diff >= 0) return 'highlight-yellow';
        if (diff <= 20 && diff > 10) return 'highlight-green';
        return '';
    },

    socketNotificationReceived: function(notification, payload) {
        Log.debug("[MMM-Sjostadstrafiken] Socket notification received:", notification);
        
        switch(notification) {
            case "SCHEDULES_LOADED":
                this.handleSchedulesLoaded(payload);
                break;
            case "DEPARTURES_UPDATED":
                this.handleDeparturesUpdated(payload);
                break;
            case "ERROR":
                this.handleError(payload);
                break;
        }
    },

    handleSchedulesLoaded: function(payload) {
        Log.info("[MMM-Sjostadstrafiken] Schedules loaded successfully");
        this.schedules = payload;
        this.status.hasSchedules = true;
        this.status.error = null;
        this.retryCount = 0;
    },

    handleDeparturesUpdated: function(payload) {
        this.departures = payload;
        this.status.hasDepartures = true;
        this.loaded = true;
        this.updateDom(1000);
    },

    handleError: function(payload) {
        Log.error("[MMM-Sjostadstrafiken] Error received:", payload);
        this.status.error = payload.message;
        this.status.hasSchedules = false;
        this.updateDom();
    }
});