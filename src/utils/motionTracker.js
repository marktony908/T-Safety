/**
 * MotionTracker utility for continuous location and speed tracking.
 */
class MotionTracker {
    constructor() {
        this.watchId = null;
        this.lastPosition = null;
        this.onUpdate = null;
        this.options = {
            enableHighAccuracy: true,
            timeout: 10000,
            maximumAge: 0
        };
    }

    start(onUpdate) {
        if (!navigator.geolocation) {
            console.error('Geolocation is not supported by this browser.');
            return false;
        }

        this.onUpdate = onUpdate;
        this.watchId = navigator.geolocation.watchPosition(
            (position) => this.handleUpdate(position),
            (error) => this.handleError(error),
            this.options
        );
        return true;
    }

    stop() {
        if (this.watchId !== null) {
            navigator.geolocation.clearWatch(this.watchId);
            this.watchId = null;
        }
    }

    handleUpdate(position) {
        const { latitude, longitude, speed, accuracy, heading } = position.coords;
        const timestamp = position.timestamp;

        let calculatedSpeed = speed;

        // Fallback if native speed is unavailable
        if (calculatedSpeed === null && this.lastPosition) {
            const distance = this.calculateDistance(
                this.lastPosition.coords.latitude,
                this.lastPosition.coords.longitude,
                latitude,
                longitude
            );
            const timeDiff = (timestamp - this.lastPosition.timestamp) / 1000; // seconds
            if (timeDiff > 0) {
                calculatedSpeed = distance / timeDiff; // meters per second
            }
        }

        // Convert speed to km/h if it exists
        const speedKmH = calculatedSpeed !== null ? calculatedSpeed * 3.6 : 0;

        const data = {
            latitude,
            longitude,
            speed: speedKmH,
            accuracy,
            heading,
            timestamp
        };

        this.lastPosition = position;
        if (this.onUpdate) {
            this.onUpdate(data);
        }
    }

    handleError(error) {
        console.error('MotionTracker Error:', error.message);
    }

    /**
     * Calculate distance between two points in meters using Haversine formula.
     */
    calculateDistance(lat1, lon1, lat2, lon2) {
        const R = 6371e3; // metres
        const φ1 = (lat1 * Math.PI) / 180;
        const φ2 = (lat2 * Math.PI) / 180;
        const Δφ = ((lat2 - lat1) * Math.PI) / 180;
        const Δλ = ((lon2 - lon1) * Math.PI) / 180;

        const a =
            Math.sin(Δφ / 2) * Math.sin(Δφ / 2) +
            Math.cos(φ1) * Math.cos(φ2) * Math.sin(Δλ / 2) * Math.sin(Δλ / 2);
        const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

        return R * c;
    }
}

export default new MotionTracker();
