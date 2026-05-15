/**
 * SafetyEngine utility for correlating safety data and generating alerts.
 */
class SafetyEngine {
    constructor() {
        this.thresholds = {
            speed: 80, // km/h
            battery: 10, // percentage
            traffic: 0.7, // Congestion factor (0-1)
            weatherSeverity: {
                'Thunderstorm': 3,
                'Drizzle': 1,
                'Rain': 2,
                'Snow': 2,
                'Atmosphere': 2, // Fog, Mist, etc.
                'Clear': 0,
                'Clouds': 1
            }
        };
    }

    evaluate(context) {
        const { speed, weather, battery, traffic } = context;
        let alerts = [];
        let riskLevel = 'low';

        // 1. Speed Evaluation
        if (speed > this.thresholds.speed) {
            alerts.push({
                type: 'speed',
                severity: 'high',
                message: `Dangerous speed: ${Math.round(speed)} km/h. Exceeds safety threshold.`
            });
            riskLevel = 'high';
        }

        // 2. Weather Evaluation
        if (weather && weather.condition) {
            const severity = this.thresholds.weatherSeverity[weather.condition] || 0;
            if (severity >= 2) {
                alerts.push({
                    type: 'weather',
                    severity: severity >= 3 ? 'high' : 'medium',
                    message: `Adverse weather (${weather.condition}). Reduced visibility/traction likelihood.`
                });
                if (riskLevel === 'low') riskLevel = 'medium';
            }
        }

        // 3. Battery Evaluation
        if (battery !== null && battery <= this.thresholds.battery) {
            alerts.push({
                type: 'battery',
                severity: 'extreme',
                message: `Critical battery (${battery}%). Emergency protocols initiated.`
            });
            riskLevel = 'extreme';
        }

        // 4. Traffic Congestion
        if (traffic > this.thresholds.traffic) {
            alerts.push({
                type: 'traffic',
                severity: 'medium',
                message: 'Heavy traffic congestion ahead. Expect delays and increased hazard.'
            });
            if (riskLevel === 'low') riskLevel = 'medium';
        }

        // 5. Context-Aware Correlation
        const isBadWeather = weather && (this.thresholds.weatherSeverity[weather.condition] || 0) >= 2;

        if (speed > 60 && isBadWeather) {
            alerts.push({
                type: 'combined',
                severity: 'high',
                message: 'COUTION: High speed in poor weather is dangerous. Slow down.'
            });
            riskLevel = 'high';
        }

        if (speed > 40 && traffic > 0.8) {
            alerts.push({
                type: 'combined',
                severity: 'high',
                message: 'High speed in heavy traffic increases collision risk.'
            });
            riskLevel = 'high';
        }

        return {
            riskLevel,
            alerts,
            timestamp: Date.now()
        };
    }
}

export default new SafetyEngine();
