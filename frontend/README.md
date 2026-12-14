# TimeTable - Academic Schedule & Assignment Management System

A modern web application for managing academic timetables, exam schedules, and assignments. Built with React, Vite, and Redux for efficient state management.

## Features

- **Timetable Management**: View and manage course timetables organized by course, branch, and semester
- **Exam Schedule**: Display exam datesheet with calendar view integration
- **History Tracking**: View historical records of schedules and assignments
- **Responsive Design**: Works seamlessly on desktop and mobile devices with Tailwind CSS
- **State Management**: Redux for predictable state management

## Tech Stack

- **Frontend Framework**: React 19.1.1
- **Build Tool**: Vite 5+
- **State Management**: Redux Toolkit & React-Redux
- **Styling**: Tailwind CSS 4.1.17
- **PDF Generation**: PDF-lib, jsPDF, React-PDF, html2pdf.js
- **Routing**: React Router DOM 7.9.5
- **Animations**: Framer Motion
- **Icons**: React Icons
- **Utilities**: html2canvas, fontkit

##  Project Structure

```
src/
├── components/
│   ├── Home.jsx              # Landing page
│   ├── TimeTable.jsx         # Timetable display component
│   ├── History.jsx           # History/records view
│   ├── Calender.jsx          # Calendar component for date selection
│   ├── NotFound.jsx          # 404 page
│   ├── assignments/
│   │   ├── Assignment.jsx    # Assignment management
│   │   └── CoverPageGenerator.jsx  # PDF cover page generator
│   └── ...
├── data/
│   ├── datesheet.json        # Exam schedule data
│   └── d1.txt               # Additional data
├── redux/
│   ├── store.js              # Redux store configuration
│   └── dataSlice.js          # Redux slice for data state
├── App.jsx                   # Main app component with routing
├── main.jsx                  # Entry point
└── index.css, App.css        # Global and component styles
```

##  Getting Started

### Prerequisites

- Node.js (v16 or higher)
- npm or yarn

### Installation

1. Clone the repository
```bash
git clone <repository-url>
cd TimeTable
```

2. Install dependencies
```bash
npm install
```

### Development

Run the development server:
```bash
npm run dev
```

The application will be available at `http://localhost:5173` (default Vite port)

### Build

Create a production build:
```bash
npm run build
```

Preview the production build:
```bash
npm run preview
```

### Linting

Check code quality:
```bash
npm run lint
```

##  Usage

### Viewing Timetables

1. Navigate to the home page
2. Select your course, branch, and semester
3. View the timetable with integrated calendar

### Managing Assignments

1. Go to the Assignments section
2. Create or select existing assignments
3. Use the cover page generator to create professional PDF covers
4. Export assignments as needed

### Viewing History

Access the History page to view past schedules and assignment records.

##  Data Files

- **datesheet.json**: Contains exam schedule data organized by courses, branches, and semesters
- **data.txt**: General data storage
- **d1.txt**: Additional reference data

##  Customization

### Styling

The project uses Tailwind CSS for styling. Modify `index.css` and `App.css` for custom styles.

### State Management

Redux store is configured in `src/redux/store.js`. Use `dataSlice.js` for managing application data state.

##  Storage

The application uses browser's `localStorage` to persist student data:
- Student details are saved and retrieved from `localStorage` with the key `studentData`

##  License

[Add your license here]

##  Contributing

[Add contribution guidelines here]

##  Support

[Add support contact information here]
