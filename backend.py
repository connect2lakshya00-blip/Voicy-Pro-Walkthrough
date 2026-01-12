from flask import Flask, render_template, request, jsonify

app = Flask(__name__)

@app.route('/')
def home():
    return render_template('index.html')

@app.route('/save', methods=['POST'])
def save_text():
    data = request.json
    text = data.get('text', '')
    # In a real app, save to DB. For now, just log or return success.
    print(f"Saved text: {text}")
    return jsonify({"status": "success", "message": "Text saved successfully!"})

if __name__ == '__main__':
    app.run(debug=True)
