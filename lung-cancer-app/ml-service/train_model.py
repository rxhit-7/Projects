import pandas as pd
import joblib
from sklearn.model_selection import train_test_split
from sklearn.preprocessing import MinMaxScaler
from sklearn.ensemble import RandomForestClassifier
from sklearn.metrics import accuracy_score

# LOAD DATASET
df = pd.read_csv("lung cancer dataset.csv")

# SELECT IMPORTANT FEATURES (MATCH EXACT COLUMN NAMES)
features = [
    "Age",
    "Smoking",
    "Air Pollution",
    "Alcohol use",
    "Genetic Risk",
    "chronic Lung Disease",   
    "Obesity"
]

target = "Level"

X = df[features]
y = df[target]

# SCALE DATA
scaler = MinMaxScaler()
X_scaled = scaler.fit_transform(X)

# SPLIT
X_train, X_test, y_train, y_test = train_test_split(
    X_scaled, y, test_size=0.2, random_state=42
)

# TRAIN MODEL
model = RandomForestClassifier(n_estimators=100)
model.fit(X_train, y_train)

# EVALUATE
y_pred = model.predict(X_test)
print("Accuracy:", accuracy_score(y_test, y_pred))

# SAVE MODEL
joblib.dump(model, "model.pkl")
joblib.dump(scaler, "scaler.pkl")

print("Model and Scaler Saved Successfully!")