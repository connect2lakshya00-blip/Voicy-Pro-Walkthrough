import streamlit as st
import sounddevice as sd
from scipy.io.wavfile import write
import requests

st.title("Automatic Speech Recognition")

duration = st.slider("Recording Duration (seconds)", 2, 10, 5)

if st.button("Record & Transcribe"):
    st.write("Recording...")
    fs = 44100
    audio = sd.rec(int(duration * fs), samplerate=fs, channels=1)
    sd.wait()

    file_name = "speech.wav"
    write(file_name, fs, audio)

    with open(file_name, "rb") as f:
        files = {"audio": f}
        response = requests.post("http://127.0.0.1:5000/transcribe", files=files)

    if response.status_code == 200:
        text = response.json()["text"]
        st.success("Recognized Text:")
        st.write(text)
    else:
        st.error("Error in transcription")
