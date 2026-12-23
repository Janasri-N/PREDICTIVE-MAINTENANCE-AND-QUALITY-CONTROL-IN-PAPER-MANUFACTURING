import os
import math
import numpy as np
import pandas as pd

# Notice: Clearly state synthetic nature
DATASET_DISCLAIMER = (
    "DISCLAIMER: This dataset consists of synthetic time-series sensor data created for software "
    "prototyping, algorithmic verification, and academic demonstration of an Industry 4.0 predictive maintenance system. "
    "It simulates vibration and thermal signatures of a DC motor-driven paper mill roller prototype and does not represent "
    "certified operational data from an active industrial paper mill."
)

CLASSES = [
    "Healthy",
    "Bearing Wear",
    "Roller Unbalance",
    "Misalignment",
    "Motor Overheating",
    "Critical Fault"
]


def generate_synthetic_dataset(samples_per_class=600, random_seed=42):
    """
    Generates a physically realistic synthetic dataset for condition monitoring
    of a paper-mill DC motor-driven roller prototype.
    """
    np.random.seed(random_seed)
    records = []

    for label in CLASSES:
        for i in range(samples_per_class):
            t = i * 0.1  # simulated time step
            noise_x = np.random.normal(0, 0.35)
            noise_y = np.random.normal(0, 0.35)
            noise_z = np.random.normal(0, 0.35)
            noise_temp = np.random.normal(0, 0.4)

            if label == "Healthy":
                # Low balanced vibration, stable normal temperature
                vx = 3.5 + 0.8 * math.sin(t * 1.0) + noise_x
                vy = 3.8 + 0.9 * math.cos(t * 1.0) + noise_y
                vz = 4.0 + 0.6 * math.sin(t * 0.5) + noise_z
                temp = 41.0 + 2.0 * math.sin(t * 0.05) + noise_temp
                speed = 60.0 + np.random.normal(0, 0.8)
                pwm = 75.0 + np.random.normal(0, 0.5)
                vib_trend = np.random.normal(0.0, 0.05)
                temp_trend = np.random.normal(0.0, 0.04)

            elif label == "Bearing Wear":
                # Gradual elevation, high frequency impact noise, moderate temperature rise
                severity = 0.5 + (i / samples_per_class) * 0.8
                vx = 6.0 * severity + 1.8 * math.sin(t * 3.5) + np.random.normal(0, 0.8)
                vy = 6.5 * severity + 2.0 * math.cos(t * 3.5) + np.random.normal(0, 0.8)
                vz = 5.0 * severity + 1.2 * math.sin(t * 2.0) + noise_z
                temp = 47.0 + 4.5 * severity + noise_temp
                speed = 59.0 + np.random.normal(0, 1.2)
                pwm = 76.0 + np.random.normal(0, 0.8)
                vib_trend = 0.35 + np.random.normal(0, 0.08)
                temp_trend = 0.20 + np.random.normal(0, 0.05)

            elif label == "Roller Unbalance":
                # Dominant 1X rotational vibration in radial planes (X & Y), stable temp
                vx = 8.5 + 4.2 * math.sin(t * 2.0) + noise_x
                vy = 8.2 + 4.0 * math.cos(t * 2.0) + noise_y
                vz = 3.5 + 0.8 * math.sin(t * 0.5) + noise_z
                temp = 43.5 + 1.8 * math.sin(t * 0.05) + noise_temp
                speed = 58.5 + 1.5 * math.sin(t * 1.0)
                pwm = 75.0 + np.random.normal(0, 0.6)
                vib_trend = np.random.normal(0.1, 0.12)
                temp_trend = np.random.normal(0.02, 0.05)

            elif label == "Misalignment":
                # Elevated vibration with prominent axial (Z) component and 2X harmonic
                vx = 6.8 + 2.5 * math.sin(t * 2.0) + noise_x
                vy = 7.0 + 2.2 * math.cos(t * 2.0) + noise_y
                vz = 8.5 + 3.8 * math.sin(t * 4.0) + noise_z  # Strong axial component
                temp = 48.0 + 2.5 * math.sin(t * 0.1) + noise_temp
                speed = 58.0 + np.random.normal(0, 1.0)
                pwm = 77.0 + np.random.normal(0, 0.8)
                vib_trend = 0.18 + np.random.normal(0, 0.08)
                temp_trend = 0.12 + np.random.normal(0, 0.04)

            elif label == "Motor Overheating":
                # High temperature > 55°C, thermal climb, vibration moderate
                temp_climb = (i / samples_per_class) * 12.0
                vx = 4.5 + 1.2 * math.sin(t * 1.0) + noise_x
                vy = 4.8 + 1.1 * math.cos(t * 1.0) + noise_y
                vz = 4.2 + 0.9 * math.sin(t * 0.5) + noise_z
                temp = 56.5 + temp_climb + noise_temp
                speed = 56.0 - 0.05 * temp_climb + np.random.normal(0, 1.1)  # Thermal derating
                pwm = 75.0
                vib_trend = np.random.normal(0.04, 0.06)
                temp_trend = 0.45 + np.random.normal(0, 0.09)

            elif label == "Critical Fault":
                # Severe vibration (>16 m/s²) and elevated temperature (>56°C)
                vx = 10.5 + 4.5 * math.sin(t * 2.5) + np.random.normal(0, 1.2)
                vy = 11.0 + 4.8 * math.cos(t * 2.5) + np.random.normal(0, 1.2)
                vz = 9.8 + 3.5 * math.sin(t * 3.0) + np.random.normal(0, 1.0)
                temp = 58.0 + 5.0 * math.sin(t * 0.08) + np.random.normal(0, 1.0)
                speed = 53.0 + np.random.normal(0, 2.5)
                pwm = 78.0 + np.random.normal(0, 1.5)
                vib_trend = 0.50 + np.random.normal(0, 0.15)
                temp_trend = 0.38 + np.random.normal(0, 0.10)

            mag = math.sqrt(vx**2 + vy**2 + vz**2)

            # Rolling window simulated approximations
            rolling_mean = mag + np.random.normal(0, 0.25)
            if label in ["Bearing Wear", "Critical Fault"]:
                rolling_std = np.random.uniform(1.2, 2.8)
            elif label == "Roller Unbalance":
                rolling_std = np.random.uniform(0.9, 2.0)
            else:
                rolling_std = np.random.uniform(0.2, 0.8)

            records.append({
                "vibration_x": round(float(vx), 3),
                "vibration_y": round(float(vy), 3),
                "vibration_z": round(float(vz), 3),
                "vibration_magnitude": round(float(mag), 3),
                "temperature": round(float(temp), 2),
                "motor_speed": round(float(speed), 1),
                "pwm": round(float(pwm), 1),
                "rolling_vib_mean": round(float(rolling_mean), 3),
                "rolling_vib_std": round(float(rolling_std), 3),
                "temp_trend": round(float(temp_trend), 3),
                "vib_trend": round(float(vib_trend), 3),
                "fault_label": label
            })

    df = pd.DataFrame(records)
    # Shuffle
    df = df.sample(frac=1.0, random_state=random_seed).reset_index(drop=True)
    return df


def save_synthetic_dataset(output_path=None):
    if output_path is None:
        base_dir = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
        output_path = os.path.join(base_dir, "data", "demo_dataset.csv")

    os.makedirs(os.path.dirname(output_path), exist_ok=True)
    df = generate_synthetic_dataset(samples_per_class=600)
    df.to_csv(output_path, index=False)
    print(f"[{output_path}] Successfully saved {len(df)} synthetic samples across {len(CLASSES)} classes.")
    return output_path, df


if __name__ == "__main__":
    path, df = save_synthetic_dataset()
    print("Dataset distribution:")
    print(df["fault_label"].value_counts())
