import React, { useState } from "react";
import { PDFDocument, StandardFonts, rgb } from "pdf-lib";
import { apiClient } from "../../api/client";
import "./CoverPageGenerator.css";
import jsLogo from "./jsimg.jpg";


// utils
const savePdfToFile = (pdfBytes, fileName) => {
  const blob = new Blob([pdfBytes], { type: "application/pdf" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
  link.click();
  URL.revokeObjectURL(url);
};

const urlToBase64 = async (url) => {
  if (!url) throw new Error("No image URL provided");

  // If it's already a data URL, return as-is
  if (typeof url === "string" && url.startsWith("data:")) return url;

  // If it's a Blob/File already, convert with FileReader
  if (typeof Blob !== "undefined" && url instanceof Blob) {
    return await new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onloadend = () => resolve(reader.result);
      reader.onerror = reject;
      reader.readAsDataURL(url);
    });
  }

  // Try fetching normally first
  try {
    const response = await fetch(url);
    if (!response.ok)
      throw new Error(`Failed to fetch image: ${response.status} ${response.statusText}`);
    const blob = await response.blob();
    return await new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onloadend = () => resolve(reader.result);
      reader.onerror = reject;
      reader.readAsDataURL(blob);
    });
  } catch (fetchErr) {
    // Fallback: attempt to load the image into a canvas and extract data URL
    try {
      return await new Promise((resolve, reject) => {
        const img = new Image();
        img.crossOrigin = "anonymous";
        img.onload = () => {
          try {
            const canvas = document.createElement("canvas");
            canvas.width = img.naturalWidth || img.width;
            canvas.height = img.naturalHeight || img.height;
            const ctx = canvas.getContext("2d");
            ctx.drawImage(img, 0, 0);
            const dataUrl = canvas.toDataURL("image/png");
            resolve(dataUrl);
          } catch (err) {
            reject(err);
          }
        };
        img.onerror = () => reject(new Error("Image load failed in fallback"));
        img.src = url;
      });
    } catch (fallbackErr) {
      throw fetchErr;
    }
  }
};

const embedImageFromDataUrl = async (pdfDoc, dataUrl) => {
  if (dataUrl.startsWith("data:image/png"))
    return await pdfDoc.embedPng(dataUrl);
  if (
    dataUrl.startsWith("data:image/jpeg") ||
    dataUrl.startsWith("data:image/jpg")
  )
    return await pdfDoc.embedJpg(dataUrl);
  if (dataUrl.startsWith("data:image/")) return await pdfDoc.embedJpg(dataUrl);
  throw new Error("Unsupported or unrecognized image format.");
};

// pdf
const generateSinglePDF = async (
  title,
  codeType,
  codeValue,
  subject,
  fileName,
  name,
  roll,
  course,
  submittedToName,
  submittedToDesignation,
  session,
  logoUrl
) => {
  const pdfDoc = await PDFDocument.create();
  const timesFont = await pdfDoc.embedFont(StandardFonts.TimesRoman);
  const timesBoldFont = await pdfDoc.embedFont(StandardFonts.TimesRomanBold);

  const A4_WIDTH = 595;
  const A4_HEIGHT = 842;
  const MARGIN_X = 80;
  const CENTER_LINE_X = A4_WIDTH / 2;
  const TEXT_COLOR = rgb(0.1, 0.1, 0.1);
  const LINE_HEIGHT_SM = 20;
  const LOGO_WIDTH = 120;
  const LOGO_HEIGHT = 140;

  let embeddedImage = null;
  try {
    const logoBase64DataUrl = await urlToBase64(logoUrl);
    embeddedImage = await embedImageFromDataUrl(pdfDoc, logoBase64DataUrl);
  } catch (err) {
    console.error("LOGO EMBEDDING FAILED.", err);
  }

  const page = pdfDoc.addPage([A4_WIDTH, A4_HEIGHT]);
  let y = A4_HEIGHT - 70;

  const titleText = title.toUpperCase();
  const titleSize = 30;
  page.drawText(titleText, {
    x:
      CENTER_LINE_X - timesBoldFont.widthOfTextAtSize(titleText, titleSize) / 2,
    y,
    size: titleSize,
    font: timesBoldFont,
    color: TEXT_COLOR,
  });

  y -= 40;
  const onText = "ON";
  const onSize = 20;
  page.drawText(onText, {
    x: CENTER_LINE_X - timesBoldFont.widthOfTextAtSize(onText, onSize) / 2,
    y,
    size: onSize,
    font: timesBoldFont,
    color: TEXT_COLOR,
  });

  y -= 40;
  const codeLabel = codeType === "subCode" ? "Sub Code" : "Lab Code";
  const codeDisplay = `${codeLabel}: ${codeValue}`;
  const codeSize = 20;
  page.drawText(codeDisplay, {
    x:
      CENTER_LINE_X -
      timesBoldFont.widthOfTextAtSize(codeDisplay, codeSize) / 2,
    y,
    size: codeSize,
    font: timesBoldFont,
    color: TEXT_COLOR,
  });

  y -= 50;
  const subjectText = subject.toUpperCase();
  const subjectSize = 28;
  page.drawText(subjectText, {
    x:
      CENTER_LINE_X -
      timesBoldFont.widthOfTextAtSize(subjectText, subjectSize) / 2,
    y,
    size: subjectSize,
    font: timesBoldFont,
    color: TEXT_COLOR,
  });

  y -= 65;

  const LOGO_Y = y - LOGO_HEIGHT;
  const LOGO_X = CENTER_LINE_X - LOGO_WIDTH / 2;

  if (embeddedImage) {
    page.drawImage(embeddedImage, {
      x: LOGO_X,
      y: LOGO_Y,
      width: LOGO_WIDTH,
      height: LOGO_HEIGHT,
    });
  } else {
    const LINE_COLOR = rgb(0.5, 0.5, 0.5);
    page.drawRectangle({
      x: LOGO_X,
      y: LOGO_Y,
      width: LOGO_WIDTH,
      height: LOGO_HEIGHT,
      borderColor: LINE_COLOR,
      borderWidth: 1,
    });
    page.drawText("LOGO FAILED", {
      x: CENTER_LINE_X - timesFont.widthOfTextAtSize("LOGO FAILED", 12) / 2,
      y: LOGO_Y + LOGO_HEIGHT / 2 - 6,
      size: 12,
      font: timesFont,
      color: rgb(1, 0, 0),
    });
  }

  y = LOGO_Y - 75;
  const universityText = "J. S. UNIVERSITY, SHIKOHABAD";
  const universitySize = 25;
  page.drawText(universityText, {
    x:
      CENTER_LINE_X -
      timesBoldFont.widthOfTextAtSize(universityText, universitySize) / 2,
    y,
    size: universitySize,
    font: timesBoldFont,
    color: TEXT_COLOR,
  });

  y -= 30;
  const sessionText = `Session: ${session || "2025-26"}`;
  const sessionSize = 20;
  page.drawText(sessionText, {
    x:
      CENTER_LINE_X -
      timesBoldFont.widthOfTextAtSize(sessionText, sessionSize) / 2,
    y,
    size: sessionSize,
    font: timesBoldFont,
    color: TEXT_COLOR,
  });

  const SUBMISSION_CONTENT_HEIGHT = 100;
  const BOTTOM_MARGIN = 130;
  const SUBMISSION_START_Y =
    (BOTTOM_MARGIN + SUBMISSION_CONTENT_HEIGHT + 20) * 0.8;

  const SUB_TO_X = MARGIN_X;
  const SUB_BY_X = A4_WIDTH - MARGIN_X - 150;
  const VALUE_OFFSET = 100;

  let y_left = SUBMISSION_START_Y;
  page.drawText("Submitted to", {
    x: SUB_TO_X,
    y: y_left,
    size: 16,
    font: timesBoldFont,
    color: TEXT_COLOR,
  });

  y_left -= LINE_HEIGHT_SM * 1.5;
  page.drawText(submittedToName, {
    x: SUB_TO_X,
    y: y_left,
    size: 16,
    font: timesFont,
    color: TEXT_COLOR,
  });

  y_left -= LINE_HEIGHT_SM;
  page.drawText(submittedToDesignation, {
    x: SUB_TO_X,
    y: y_left,
    size: 14,
    font: timesFont,
    color: TEXT_COLOR,
  });

  let y_right = SUBMISSION_START_Y;
  page.drawText("Submitted By", {
    x: SUB_BY_X - 20,
    y: y_right,
    size: 16,
    font: timesBoldFont,
    color: TEXT_COLOR,
  });

  y_right -= LINE_HEIGHT_SM * 1.5;
  page.drawText(``, {
    x: SUB_BY_X - 20,
    y: y_right,
    size: 16,
    font: timesFont,
    color: TEXT_COLOR,
  });
  page.drawText(name, {
     x: SUB_BY_X - 20,
      y: y_right,
      size: 14,
      font: timesFont,
      color: TEXT_COLOR,
  });


  y_right -= LINE_HEIGHT_SM;
    const EnrollmentDisplay = `${roll}`;
    page.drawText(EnrollmentDisplay, {
      x: SUB_BY_X - 20,
      y: y_right,
      size: 14,
      font: timesFont,
      color: TEXT_COLOR,
    });

  if (course) {
    y_right -= LINE_HEIGHT_SM;
    const courseDisplay = `${course}`;
    page.drawText(courseDisplay, {
      x: SUB_BY_X - 20,
      y: y_right,
      size: 14,
      font: timesFont,
      color: TEXT_COLOR,
    });
  }

  const pdfBytes = await pdfDoc.save();
  savePdfToFile(pdfBytes, fileName);
};

// default
const defaultDetails = [
  {
    title: "Assignment File",
    codeType: "subCode",
    codeValue: "BTCS-501",
    subject: "Database Management System",
    teacher: "Pradeep Kumar",
    designation: "Assistant Professor (CSE)",
    course: "",
    session: "2025-26",
  },
];
const defaultPreviewData = defaultDetails[0];

// component
export default function Assignments() {
  const [name, setName] = useState("");
  const [roll, setRoll] = useState("");
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  const [customTitle, setCustomTitle] = useState("");
  const [customCodeType, setCustomCodeType] = useState("subCode");
  const [customCodeValue, setCustomCodeValue] = useState("");
  const [customSubject, setCustomSubject] = useState("");
  const [customCourse, setCustomCourse] = useState("");
  const [customSubmittedToName, setCustomSubmittedToName] = useState("");
  const [customSubmittedToDesignation, setCustomSubmittedToDesignation] =
    useState("");
  const [customSession, setCustomSession] = useState("");

  const isCustomFieldFilled =
    customTitle ||
    customCodeValue ||
    customSubject ||
    customSubmittedToName ||
    customSubmittedToDesignation ||
    customSession;

  const getPreviewData = () => {
    if (isCustomFieldFilled) {
      return {
        title: customTitle || "Assignment File",
        codeType: customCodeType,
        codeValue: customCodeValue || "N/A",
        subject: customSubject || "CUSTOM SUBJECT",
        teacher: customSubmittedToName || "Faculty Name",
        designation: customSubmittedToDesignation || "Designation",
        course: customCodeType === "labCode" ? customCourse : "",
        session: customSession || "2025-26",
      };
    }
    return { ...defaultPreviewData, session: defaultPreviewData.session || "2025-26" };
  };

  const currentPreview = getPreviewData();

  const generatePDFs = async () => {
    if (!name || !roll) {
      setError("Please enter both Name and Roll Number (Mandatory fields).");
      return;
    }
    setError("");
    setIsLoading(true);

    try {
      if (isCustomFieldFilled) {
        const finalTitle = customTitle || "Assignment File";
        const finalSubject = customSubject || "CUSTOM SUBJECT";
        const finalCodeValue = customCodeValue || "N/A";
        const finalSubmittedToName = customSubmittedToName || "Faculty Name";
        const finalSubmittedToDesignation =
          customSubmittedToDesignation || "Designation";

        const safeSubject = finalSubject.replace(/[^a-zA-Z0-9]/g, "_");
        const safeCode = finalCodeValue.replace(/[^a-zA-Z0-9]/g, "");
        const finalFileName = `${safeSubject}_${safeCode}_${name}.pdf`;
        const finalCourse = customCodeType === "labCode" ? customCourse : "";

        apiClient
          .post("/assignments", {
            studentName: name.trim(),
            rollNumber: roll.trim(),
            mode: "CUSTOM",
            title: finalTitle,
            subject: finalSubject,
            codeType: customCodeType,
            codeValue: finalCodeValue,
            course: finalCourse || null,
            submittedToName: finalSubmittedToName,
            submittedToDesignation: finalSubmittedToDesignation,
            session: customSession || "2025-26",
          })
          .catch(() => {});

        await generateSinglePDF(
          finalTitle,
          customCodeType,
          finalCodeValue,
          finalSubject,
          finalFileName,
          name,
          roll,
          finalCourse,
          finalSubmittedToName,
          finalSubmittedToDesignation,
          customSession || "2025-26",
          jsLogo
        );
      } else {
        apiClient
          .post("/assignments", {
            studentName: name.trim(),
            rollNumber: roll.trim(),
            mode: "PRESET",
            title: "Print 3 Preset",
            subject: "DBMS, DAA, Machine Learning",
            session: customSession || "2025-26",
          })
          .catch(() => {});

        const fullDefaultDetails = [
          {
            title: "Assignment File",
            codeType: "subCode",
            codeValue: "BTCS-501",
            subject: "Database Management System",
            fileName: "DBMS_Assignment.pdf",
            teacher: "Pradeep Kumar",
            designation: "Assistant Professor (CSE)",
            course: "",
          },
          {
            title: "Assignment File",
            codeType: "subCode",
            codeValue: "BTCS-503",
            subject: "Design & Analysis of Algorithms",
            fileName: "DAA_Assignment.pdf",
            teacher: "Pradeep Kumar",
            designation: "Assistant Professor (CSE)",
            course: "",
          },
          {
            title: "Assignment",
            codeType: "subCode",
            codeValue: "BTCS055",
            subject: "Machine Learning",
            fileName: "ML_Assignment.pdf",
            teacher: "Pradeep Kumar",
            designation: "Assistant Professor (CSE)",
            course: "",
          },
        ];

        for (const defaults of fullDefaultDetails) {
          await generateSinglePDF(
            defaults.title,
            defaults.codeType,
            defaults.codeValue,
            defaults.subject,
            defaults.fileName,
            name,
            roll,
            defaults.course,
            defaults.teacher,
            defaults.designation,
            defaults.session || "2025-26",
            jsLogo
          );
        }
      }
    } catch (err) {
      setError("Error generating PDF files.");
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="w-full max-w-3xl mx-auto px-4 py-6">
      <div className="assignment-panel !max-w-none !w-full !m-0 !border-0">
        <h1 className="assignment-title">Enter Your Details</h1>
        {error && <div className="assignment-error">{error}</div>}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="input-group">
            <label className="assignment-label mandatory">Name</label>
            <input
              className="assignment-input w-full"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </div>

          <div className="input-group">
            <label className="assignment-label mandatory">Enrollment No.</label>
            <input
              className="assignment-input w-full"
              value={roll}
              onChange={(e) => setRoll(e.target.value)}
            />
          </div>
        </div>

        <hr />
        <h3>Optional Details</h3>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="input-group">
            <label className="assignment-label">Title</label>
            <input
              className="assignment-input w-full"
              value={customTitle}
              onChange={(e) => setCustomTitle(e.target.value)}
            />
          </div>

          <div className="input-group">
            <label className="assignment-label">Subject</label>
            <input
              className="assignment-input w-full"
              value={customSubject}
              onChange={(e) => setCustomSubject(e.target.value)}
            />
          </div>

          <div className="input-group">
            <label className="assignment-label">Session</label>
            <input
              className="assignment-input w-full"
              placeholder="e.g. 2025-26"
              value={customSession}
              onChange={(e) => setCustomSession(e.target.value)}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="input-group">
              <label className="assignment-label">Code Type</label>
              <select
                className="assignment-input w-full"
                value={customCodeType}
                onChange={(e) => setCustomCodeType(e.target.value)}
              >
                <option value="subCode">Sub Code</option>
                <option value="labCode">Lab Code</option>
              </select>
            </div>
            <div className="input-group">
              <label className="assignment-label">Code Value</label>
              <input
                className="assignment-input w-full"
                value={customCodeValue}
                onChange={(e) => setCustomCodeValue(e.target.value)}
              />
            </div>
          </div>
        </div>

        {customCodeType === "labCode" && (
          <div className="input-group mt-4">
            <label className="assignment-label">Course</label>
            <input
              className="assignment-input w-full"
              value={customCourse}
              onChange={(e) => setCustomCourse(e.target.value)}
            />
          </div>
        )}

        <hr />

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="input-group">
            <label className="assignment-label">
              Submitted To (Teacher Name)
            </label>
            <input
              className="assignment-input w-full"
              value={customSubmittedToName}
              onChange={(e) => setCustomSubmittedToName(e.target.value)}
            />
          </div>

          <div className="input-group">
            <label className="assignment-label">Designation</label>
            <input
              className="assignment-input w-full"
              value={customSubmittedToDesignation}
              onChange={(e) => setCustomSubmittedToDesignation(e.target.value)}
            />
          </div>
        </div>

        <button
          className="assignment-btn mt-4"
          onClick={generatePDFs}
          disabled={isLoading}
        >
          {isLoading
            ? "Generating..."
            : isCustomFieldFilled
            ? "Download Custom PDF"
            : "Download All 3 Default PDFs"}
        </button>
      </div>
    </div>
  );
}
