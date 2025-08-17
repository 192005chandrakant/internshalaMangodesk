# AI Meeting Notes Summarizer

An intelligent meeting notes summarizer built with the MERN stack that leverages Google's Gemini AI to generate comprehensive summaries from meeting transcripts and documents.

## Features

- **Document Upload**: Support for multiple file formats (PDF, DOCX, TXT) via Cloudinary storage
- **AI-Powered Summarization**: Advanced summarization using Google Gemini AI
- **RAG Capability**: Retrieval-Augmented Generation with Hugging Face embeddings for enhanced context understanding
- **Custom Prompts**: Personalize summary generation with custom instructions
- **PDF/Image Export**: Export summaries as PDFs or high-resolution images
- **Dark/Light Theme**: Modern UI with theme switching
- **File Management**: Persistent storage of documents and summaries in MongoDB

## Tech Stack

### Backend
- **Node.js & Express**: RESTful API server
- **MongoDB & Mongoose**: Document database for data persistence
- **Cloudinary**: Cloud-based file storage and management
- **Google Gemini AI**: Advanced language model for summarization
- **Hugging Face Transformers**: Embeddings for RAG implementation
- **Multer**: File upload middleware
- **PDF Processing**: pdf-parse, mammoth for document parsing

### Frontend
- **React 18**: Modern UI library with hooks and components
- **Tailwind CSS**: Utility-first CSS framework
- **React Router**: Client-side routing
- **Axios**: HTTP client for API requests
- **react-to-print**: PDF generation functionality
- **html-to-image**: Image export capabilities
- **React Icons**: Comprehensive icon library

## Prerequisites

- Node.js (v16 or higher)
- npm or yarn
- MongoDB (local installation or MongoDB Atlas)
- Google Gemini API key
- Cloudinary account
- Hugging Face account (for embeddings)

## Installation & Setup

### 1. Clone the Repository
```bash
git clone <repository-url>
cd internshalamango
```

### 2. Backend Setup
```bash
cd backend
npm install
```

Create a `.env` file in the backend directory:
```env
# Server Configuration
NODE_ENV=development
PORT=5002

# Database
MONGODB_URI=mongodb+srv://your_mongodb_connection_string

# AI Services
GEMINI_API_KEY=your_google_gemini_api_key
HUGGING_FACE_ACCESS_TOKEN=your_hugging_face_token

# Cloudinary Configuration
CLOUDINARY_CLOUD_NAME=your_cloud_name
CLOUDINARY_API_KEY=your_cloudinary_api_key
CLOUDINARY_API_SECRET=your_cloudinary_api_secret

# Email Configuration (Optional)
EMAIL_SERVICE=gmail
EMAIL_USER=your_email@gmail.com
EMAIL_PASS=your_app_password

# Security
JWT_SECRET=your_jwt_secret_here
```

Start the backend server:
```bash
npm run dev
```

### 3. Frontend Setup
```bash
cd frontend
npm install
```

Create a `.env` file in the frontend directory:
```env
REACT_APP_API_URL=http://localhost:5002/api
REACT_APP_CLOUDINARY_CLOUD_NAME=your_cloud_name
REACT_APP_CLOUDINARY_UPLOAD_PRESET=your_upload_preset
```

Start the frontend development server:
```bash
npm start
```

## API Configuration

### Google Gemini API
1. Visit [Google AI Studio](https://ai.google.dev/)
2. Create a new project and enable the Gemini API
3. Generate an API key and add it to your `.env` file

### Cloudinary Setup
1. Sign up at [Cloudinary](https://cloudinary.com/)
2. Get your cloud name, API key, and API secret from the dashboard
3. Create an upload preset for your application
4. Add credentials to your `.env` files

### Hugging Face Setup
1. Create account at [Hugging Face](https://huggingface.co/)
2. Generate an access token from your profile settings
3. Add the token to your backend `.env` file

## Usage

1. **Upload Documents**: Use the upload interface to add meeting transcripts (PDF, DOCX, TXT)
2. **Add Custom Prompts**: Provide specific instructions for summary generation
3. **Generate Summary**: The AI will process your document using Gemini and RAG
4. **Export Results**: Download summaries as PDF or save as images
5. **Manage History**: View and manage previously generated summaries

## Project Structure

```
internshalamango/
├── backend/
│   ├── controllers/        # Business logic handlers
│   ├── models/            # MongoDB schemas
│   ├── routes/            # API endpoints
│   ├── services/          # External service integrations
│   ├── middleware/        # Custom middleware
│   ├── config/           # Configuration files
│   └── server.js         # Entry point
├── frontend/
│   ├── src/
│   │   ├── components/   # Reusable UI components
│   │   ├── pages/        # Main application pages
│   │   ├── contexts/     # React context providers
│   │   ├── utils/        # Utility functions
│   │   └── styles/       # CSS and styling
│   └── public/           # Static assets
└── README.md
```

## Deployment

### Backend Deployment (Render/Railway/Heroku)
1. Create a new web service
2. Connect your GitHub repository
3. Set build command: `npm install`
4. Set start command: `npm start`
5. Add all environment variables from your `.env` file

### Frontend Deployment (Netlify/Vercel)
1. Create a new site from your GitHub repository
2. Set build command: `npm run build`
3. Set publish directory: `build`
4. Add environment variables for React app

## Environment Variables Reference

### Backend
- `GEMINI_API_KEY`: Google Gemini AI API key
- `MONGODB_URI`: MongoDB connection string
- `CLOUDINARY_*`: Cloudinary credentials for file storage
- `HUGGING_FACE_ACCESS_TOKEN`: HF token for embeddings
- `PORT`: Server port (default: 5002)

### Frontend
- `REACT_APP_API_URL`: Backend API URL
- `REACT_APP_CLOUDINARY_CLOUD_NAME`: Cloudinary cloud name
- `REACT_APP_CLOUDINARY_UPLOAD_PRESET`: Upload preset name

## Troubleshooting

### Common Issues
1. **Module not found errors**: Run `npm install` in the respective directory
2. **API connection issues**: Verify environment variables and API keys
3. **File upload failures**: Check Cloudinary configuration and upload preset
4. **Build errors**: Ensure all dependencies are properly installed

### Security Notes
- Never commit `.env` files to version control
- Use environment-specific configurations for production
- Implement proper API rate limiting for production use
- Consider implementing user authentication for multi-user scenarios

## License

This project is licensed under the ISC License.
