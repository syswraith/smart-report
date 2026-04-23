import express from "express"
import cors from "cors"
import multer from "multer"
import Tesseract from "tesseract.js"
import dotenv from "dotenv"
import { GoogleGenerativeAI } from "@google/generative-ai"

dotenv.config()
const app = express()
const upload = multer({ dest: "uploads/" })
app.use(cors())
app.use(express.json())

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY)
const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash" })

let errorCount = 0

app.post("/api/ocr", upload.single("file"), async (req, res) => {
  if (errorCount > 4) {
    return res.status(400).json({ error: "Invalid document" })
  }

  try {
    const result = await Tesseract.recognize(req.file.path, "eng")
    const text = result.data.text

    const nameMatch = text.match(/Name[:\-]?\s*(.+)/i)
    const dateMatch = text.match(/Date[:\-]?\s*([0-9\/\-]+)/i)
    const diagnosisMatch = text.match(/Diagnosis[:\-]?\s*(.+)/i)
    const doctorMatch = text.match(/Doctor[:\-]?\s*(.+)/i)

    const extracted = {
      name: nameMatch ? nameMatch[1].trim() : "",
      date: dateMatch ? dateMatch[1].trim() : "",
      diagnosis: diagnosisMatch ? diagnosisMatch[1].trim() : "",
      doctor: doctorMatch ? doctorMatch[1].trim() : "",
      otherRemarks: ""
    }

    // Find leftover text (lines not already captured)
    let usedParts = [
      nameMatch ? nameMatch[0] : "",
      dateMatch ? dateMatch[0] : "",
      diagnosisMatch ? diagnosisMatch[0] : "",
      doctorMatch ? doctorMatch[0] : ""
    ].filter(Boolean)

    const otherRemarksRaw = text
      .split("\n")
      .map(line => line.trim())
      .filter(
        line =>
          line &&
          !usedParts.some(part =>
            line.toLowerCase().includes(part.toLowerCase())
          )
      )
      .join(" ")

    if (otherRemarksRaw) {
      try {
        const prompt = `
You are given noisy OCR text from a medical report. 
Clean it up, summarise it clearly, and preserve any useful information 
that doesn’t fall under Name, Date, Diagnosis, or Doctor, or Other Remarks.
Also check for common spelling mistakes that you think an OCR service can
make. Name and Doctor are names and should look like actual names.

OCR Text:
${otherRemarksRaw}

Return only the final concise "Other Remarks".
        `
        const resultGemini = await model.generateContent(prompt)
        extracted.otherRemarks = resultGemini.response.text().trim()
      } catch (geminiErr) {
        console.warn("Gemini summarisation failed:", geminiErr.message)
        extracted.otherRemarks = otherRemarksRaw
      }
    }

    res.json(extracted)
  } catch (err) {
    errorCount++
    res.status(500).json({ error: "OCR failed", details: err.message })
  }
})

app.listen(5000, () => console.log("Server running on port 5000"))

