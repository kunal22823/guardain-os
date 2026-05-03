# from flask import Flask, request, jsonify
# from flask_cors import CORS
# import numpy as np
# from datetime import datetime

# app = Flask(__name__)
# CORS(app)

# # ─────────────────────────────────────────────
# # AQI Category helpers
# # ─────────────────────────────────────────────

# def get_aqi_category(aqi):
#     if aqi <= 50:
#         return {"label": "Good", "color": "#00e400", "emoji": "😊"}
#     elif aqi <= 100:
#         return {"label": "Moderate", "color": "#ffff00", "emoji": "😐"}
#     elif aqi <= 150:
#         return {"label": "Unhealthy for Sensitive Groups", "color": "#ff7e00", "emoji": "😷"}
#     elif aqi <= 200:
#         return {"label": "Unhealthy", "color": "#ff0000", "emoji": "🤢"}
#     elif aqi <= 300:
#         return {"label": "Very Unhealthy", "color": "#8f3f97", "emoji": "🤮"}
#     else:
#         return {"label": "Hazardous", "color": "#7e0023", "emoji": "☠️"}


# # ─────────────────────────────────────────────
# # Exponential Smoothing Prediction
# # ─────────────────────────────────────────────

# def exponential_smoothing(series, alpha=0.3):
#     """Single exponential smoothing"""
#     if not series:
#         return []
#     smoothed = [series[0]]
#     for val in series[1:]:
#         smoothed.append(alpha * val + (1 - alpha) * smoothed[-1])
#     return smoothed


# def predict_next_n(series, n=6, alpha=0.3):
#     """Predict next n AQI values using exponential smoothing"""
#     if len(series) < 2:
#         return [series[-1]] * n if series else [0] * n

#     smoothed = exponential_smoothing(series, alpha)
#     last = smoothed[-1]

#     # Compute trend from last few points
#     window = min(6, len(smoothed))
#     if window >= 2:
#         trend = (smoothed[-1] - smoothed[-window]) / (window - 1)
#     else:
#         trend = 0

#     predictions = []
#     for i in range(1, n + 1):
#         predicted = last + trend * i
#         # Add small damping to avoid runaway
#         predicted = max(0, min(500, predicted))
#         predictions.append(round(predicted, 1))

#     return predictions


# # ─────────────────────────────────────────────
# # Risk Scoring
# # ─────────────────────────────────────────────

# def compute_risk_score(aqi, health_condition, age):
#     """
#     Returns a risk score 0-100 based on AQI, health condition, and age.
#     """
#     # Base score from AQI (0-60 points)
#     if aqi <= 50:
#         base = aqi * 0.2
#     elif aqi <= 100:
#         base = 10 + (aqi - 50) * 0.4
#     elif aqi <= 150:
#         base = 30 + (aqi - 100) * 0.4
#     elif aqi <= 200:
#         base = 50 + (aqi - 150) * 0.3
#     elif aqi <= 300:
#         base = 65 + (aqi - 200) * 0.15
#     else:
#         base = 80 + min(20, (aqi - 300) * 0.1)

#     # Health condition multiplier (0-25 points)
#     health_bonus = 0
#     if health_condition == 'asthma':
#         health_bonus = 25
#     elif health_condition == 'sensitive':
#         health_bonus = 15
#     else:
#         health_bonus = 0

#     # Age factor (0-15 points)
#     age = int(age) if age else 30
#     if age < 12 or age > 65:
#         age_bonus = 15
#     elif age > 55:
#         age_bonus = 10
#     elif age < 18:
#         age_bonus = 8
#     else:
#         age_bonus = 0

#     raw_score = base + health_bonus + age_bonus
#     return min(100, round(raw_score, 1))


# def get_risk_level(score):
#     if score < 20:
#         return "Low"
#     elif score < 40:
#         return "Moderate"
#     elif score < 65:
#         return "High"
#     elif score < 80:
#         return "Very High"
#     else:
#         return "Critical"


# # ─────────────────────────────────────────────
# # Smart Recommendations
# # ─────────────────────────────────────────────

# RECOMMENDATIONS = {
#     'normal': {
#         'good':       ["Enjoy outdoor activities freely", "Great day for a run or walk", "Air quality is excellent today"],
#         'moderate':   ["Sensitive individuals should limit prolonged outdoor exertion", "Good day for most activities"],
#         'usg':        ["Reduce prolonged outdoor exertion", "Consider wearing a mask outdoors", "Keep windows closed"],
#         'unhealthy':  ["Limit time outdoors", "Wear N95 mask if going out", "Avoid heavy outdoor exercise"],
#         'very_unhealthy': ["Stay indoors", "Use air purifier if available", "Avoid all outdoor activities"],
#         'hazardous':  ["Do NOT go outdoors", "Seal windows and doors", "Seek emergency help if breathing issues arise"]
#     },
#     'sensitive': {
#         'good':       ["Enjoy outdoor activities", "Good air quality for you today"],
#         'moderate':   ["Limit prolonged outdoor exertion", "Keep rescue medication nearby"],
#         'usg':        ["Avoid outdoor exertion", "Wear mask outdoors", "Keep windows closed"],
#         'unhealthy':  ["Stay indoors", "Use air purifier", "Contact doctor if symptoms appear"],
#         'very_unhealthy': ["Strict indoor rest", "Emergency inhaler on standby", "Notify emergency contact"],
#         'hazardous':  ["Emergency mode: stay indoors", "Contact doctor immediately if any symptoms", "Do not attempt to go outdoors"]
#     },
#     'asthma': {
#         'good':       ["Enjoy light outdoor activity", "Keep inhaler accessible as always", "Good air day for you"],
#         'moderate':   ["Keep inhaler accessible at all times", "Limit strenuous outdoor exercise", "Monitor breathing"],
#         'usg':        ["Avoid outdoor activity", "Use inhaler as prescribed", "AQI rising — reschedule outdoor tasks"],
#         'unhealthy':  ["Limit time outdoors", "Keep inhaler accessible", "AQI rising — reschedule outdoor tasks", "Wear N95 mask if you must go out"],
#         'very_unhealthy': ["Stay indoors strictly", "Inhaler on standby", "Notify emergency contact", "Avoid any outdoor exposure"],
#         'hazardous':  ["Critical: Stay indoors, seal doors/windows", "Take prescribed medications", "Call emergency contact immediately", "Go to hospital if breathing worsens"]
#     }
# }

# def get_recommendations(aqi, health_condition, age):
#     if aqi <= 50:
#         bucket = 'good'
#     elif aqi <= 100:
#         bucket = 'moderate'
#     elif aqi <= 150:
#         bucket = 'usg'
#     elif aqi <= 200:
#         bucket = 'unhealthy'
#     elif aqi <= 300:
#         bucket = 'very_unhealthy'
#     else:
#         bucket = 'hazardous'

#     cond = health_condition if health_condition in RECOMMENDATIONS else 'normal'
#     recs = RECOMMENDATIONS[cond][bucket]

#     # Add age-specific tip
#     age = int(age) if age else 30
#     if (age < 12 or age > 65) and aqi > 100:
#         recs = list(recs) + ["Extra caution recommended for your age group"]

#     return recs


# # ─────────────────────────────────────────────
# # API Endpoints
# # ─────────────────────────────────────────────

# @app.route('/health', methods=['GET'])
# def health():
#     return jsonify({"status": "ok", "service": "AEG Flask AI Engine"})


# @app.route('/predict', methods=['POST'])
# def predict():
#     """
#     Body: { "history": [aqi_values], "health_condition": "asthma", "age": 27, "current_aqi": 158 }
#     Returns: predictions, risk_score, recommendations, category
#     """
#     try:
#         data = request.get_json()
#         history = data.get('history', [])
#         health_condition = data.get('health_condition', 'normal')
#         age = data.get('age', 30)
#         current_aqi = data.get('current_aqi', history[-1] if history else 0)

#         # If no history, use current AQI as single point
#         if not history:
#             history = [current_aqi]

#         # Prediction for next 6 hours
#         predictions = predict_next_n(history, n=6, alpha=0.3)

#         # Risk scoring
#         risk_score = compute_risk_score(current_aqi, health_condition, age)
#         risk_level = get_risk_level(risk_score)

#         # Recommendations
#         recommendations = get_recommendations(current_aqi, health_condition, age)

#         # AQI category
#         category = get_aqi_category(current_aqi)

#         # Trend analysis
#         if len(history) >= 3:
#             recent_avg = np.mean(history[-3:])
#             older_avg = np.mean(history[:max(1, len(history)-3)])
#             trend = "rising" if recent_avg > older_avg + 5 else "falling" if recent_avg < older_avg - 5 else "stable"
#         else:
#             trend = "stable"

#         return jsonify({
#             "current_aqi": current_aqi,
#             "predictions": predictions,  # next 6 hours
#             "prediction_hours": [f"+{i+1}h" for i in range(6)],
#             "risk_score": risk_score,
#             "risk_level": risk_level,
#             "recommendations": recommendations,
#             "category": category,
#             "trend": trend,
#             "smoothed_history": exponential_smoothing(history[-24:], alpha=0.3)
#         })
#     except Exception as e:
#         return jsonify({"error": str(e)}), 500


# @app.route('/risk', methods=['POST'])
# def risk():
#     """Quick risk score endpoint"""
#     try:
#         data = request.get_json()
#         aqi = data.get('aqi', 0)
#         health_condition = data.get('health_condition', 'normal')
#         age = data.get('age', 30)

#         score = compute_risk_score(aqi, health_condition, age)
#         level = get_risk_level(score)
#         category = get_aqi_category(aqi)

#         return jsonify({
#             "risk_score": score,
#             "risk_level": level,
#             "category": category
#         })
#     except Exception as e:
#         return jsonify({"error": str(e)}), 500


# @app.route('/recommendations', methods=['POST'])
# def recommendations():
#     """Get health recommendations"""
#     try:
#         data = request.get_json()
#         aqi = data.get('aqi', 0)
#         health_condition = data.get('health_condition', 'normal')
#         age = data.get('age', 30)

#         recs = get_recommendations(aqi, health_condition, age)
#         category = get_aqi_category(aqi)

#         return jsonify({
#             "recommendations": recs,
#             "category": category,
#             "aqi": aqi
#         })
#     except Exception as e:
#         return jsonify({"error": str(e)}), 500


# if __name__ == '__main__':
#     app.run(host='0.0.0.0', port=5001, debug=True)

from flask import Flask, request, jsonify
from flask_cors import CORS
import numpy as np

app = Flask(__name__)
CORS(app)

# ─────────────────────────────────────────────
# AQI CATEGORY
# ─────────────────────────────────────────────
def get_aqi_category(aqi):
    if aqi <= 50:
        return {"label": "Good", "color": "#00e400"}
    elif aqi <= 100:
        return {"label": "Moderate", "color": "#ffff00"}
    elif aqi <= 150:
        return {"label": "USG", "color": "#ff7e00"}
    elif aqi <= 200:
        return {"label": "Unhealthy", "color": "#ff0000"}
    elif aqi <= 300:
        return {"label": "Very Unhealthy", "color": "#8f3f97"}
    else:
        return {"label": "Hazardous", "color": "#7e0023"}


# ─────────────────────────────────────────────
# SMOOTHING + PREDICTION
# ─────────────────────────────────────────────
def exponential_smoothing(series, alpha=0.3):
    if not series:
        return []
    smoothed = [series[0]]
    for val in series[1:]:
        smoothed.append(alpha * val + (1 - alpha) * smoothed[-1])
    return smoothed


def predict_next_n(series, n=6):
    if len(series) < 2:
        return [series[-1]] * n if series else [0] * n

    smoothed = exponential_smoothing(series)
    last = smoothed[-1]

    trend = (smoothed[-1] - smoothed[-3]) / 2 if len(smoothed) >= 3 else 0

    return [round(max(0, min(500, last + trend * i)), 1) for i in range(1, n + 1)]


# ─────────────────────────────────────────────
# RISK SCORE
# ─────────────────────────────────────────────
def compute_risk_score(aqi, health_condition, age):
    base = min(80, aqi * 0.4)

    bonus = 0
    if health_condition == "asthma":
        bonus += 20
    elif health_condition == "sensitive":
        bonus += 10

    if age < 12 or age > 65:
        bonus += 15

    return min(100, round(base + bonus, 1))


# ─────────────────────────────────────────────
# 🔥 SMART TRAVEL LOGIC
# ─────────────────────────────────────────────
def get_best_travel_window(history):
    if len(history) < 6:
        return ["Insufficient data"], ["Insufficient data"]

    indexed = list(enumerate(history[-24:]))  # last 24 hours
    sorted_data = sorted(indexed, key=lambda x: x[1])

    best = sorted_data[:3]
    worst = sorted_data[-3:]

    best_hours = [f"{h[0]}:00" for h in best]
    worst_hours = [f"{h[0]}:00" for h in worst]

    return best_hours, worst_hours


def generate_travel_suggestion(history, predictions, health_condition, risk_level):
    best, worst = get_best_travel_window(history)

    suggestion = f"🟢 Best travel time: {', '.join(best)}. "
    suggestion += f"\n🔴 Avoid: {', '.join(worst)}."
    #predictions.append(200)
    #print(predictions)
    if max(predictions) > 150:
        suggestion += " \n⚠️ AQI expected to rise later today."

    if health_condition == "asthma":
        suggestion += " \n💊 Prefer early morning travel."

    if risk_level in ["High", "Critical"]:
        suggestion += "\n 🚫 Limit outdoor movement."

    return suggestion


# ─────────────────────────────────────────────
# PREDICT API (MAIN AI ENGINE)
# ─────────────────────────────────────────────
@app.route('/predict', methods=['POST'])
def predict():
    try:
        data = request.get_json()

        history = data.get("history", [])
        health = data.get("health_condition", "normal")
        age = int(data.get("age", 30))
        current = data.get("current_aqi", history[-1] if history else 0)

        if not history:
            history = [current]

        predictions = predict_next_n(history)

        risk_score = compute_risk_score(current, health, age)

        if risk_score < 40:
            risk_level = "Low"
        elif risk_score < 65:
            risk_level = "Moderate"
        elif risk_score < 80:
            risk_level = "High"
        else:
            risk_level = "Critical"

        category = get_aqi_category(current)

        # 🔥 SMART TRAVEL
        travel = generate_travel_suggestion(
            history, predictions, health, risk_level
        )

        return jsonify({
            "current_aqi": current,
            "predictions": predictions,
            "risk_score": risk_score,
            "risk_level": risk_level,
            "category": category,
            "travel_suggestion": travel
        })

    except Exception as e:
        return jsonify({"error": str(e)}), 500


# ─────────────────────────────────────────────
# RUN SERVER
# ─────────────────────────────────────────────
if __name__ == "__main__":
    app.run(host="0.0.0.0", port=5001, debug=True)