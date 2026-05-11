# Metadata Remover

A secure web application that removes metadata from Microsoft Office documents (Word, Excel, PowerPoint) while preserving the original file names and content.

## Features

- **Multiple Format Support**: Process .docx, .xlsx, and .pptx files
- **Complete Metadata Removal**: Removes author information, creation dates, comments, and hidden personal data
- **Original File Names Preserved**: Download cleaned files with their original names
- **Secure Processing**: All processing happens server-side with no permanent file storage
- **Modern UI**: Clean, responsive interface with drag-and-drop file upload
- **Batch Processing**: Process multiple files simultaneously
- **Progress Tracking**: Real-time status updates for each file

## Tech Stack

- **Frontend**: Next.js 14, TypeScript, Tailwind CSS, React Dropzone
- **Backend**: Next.js API Routes, Node.js
- **Document Processing**: JSZip for Office Open XML manipulation
- **Icons**: Lucide React

## Getting Started

### Prerequisites

- Node.js 18+ 
- npm or yarn

### Installation

1. Clone the repository:
```bash
git clone <repository-url>
cd metadata-remover
```

2. Install dependencies:
```bash
npm install
```

3. Run the development server:
```bash
npm run dev
```

4. Open [http://localhost:3000](http://localhost:3000) in your browser.

## How It Works

### Metadata Removal Process

1. **File Upload**: Users drag and drop or select Office documents
2. **Validation**: Files are validated for type and size (max 50MB)
3. **Processing**: Server-side processing removes metadata:
   - **Word Documents**: Removes core properties, custom properties, comments, and personal information
   - **Excel Documents**: Removes workbook properties, shared strings with personal data
   - **PowerPoint Documents**: Removes presentation properties, comments, and notes content
4. **Download**: Cleaned files are returned with original names preserved

### Security Features

- No permanent file storage
- In-memory processing only
- Server-side validation and sanitization
- HTTPS enforcement in production

## API Endpoints

### POST /api/process

Processes a single Office document and removes metadata.

**Request:**
- Method: POST
- Content-Type: multipart/form-data
- Body: File upload

**Response:**
```json
{
  "success": boolean,
  "filename": string,
  "data": ArrayBuffer,
  "originalSize": number,
  "processedSize": number,
  "metadataRemoved": string[]
}
```

## File Structure

```
src/
├── app/
│   ├── api/process/route.ts    # File processing API
│   ├── layout.tsx              # Root layout
│   └── page.tsx                # Main application
├── components/
│   ├── FileUpload.tsx          # Drag-and-drop upload
│   └── FileProcessor.tsx       # Processing status and results
├── lib/
│   ├── types.ts                # TypeScript definitions
│   └── utils.ts                # Utility functions
```

## Supported File Types

- **Word Documents** (.docx): Microsoft Word 2007+
- **Excel Spreadsheets** (.xlsx): Microsoft Excel 2007+
- **PowerPoint Presentations** (.pptx): Microsoft PowerPoint 2007+

## Metadata Removed

### Common Metadata (All Formats)
- Core properties (title, subject, creator, keywords)
- Custom properties
- Application properties
- Creation and modification timestamps
- Last modified by information

### Word-Specific Metadata
- Document comments
- Personal information in document.xml
- Author initials and names

### Excel-Specific Metadata
- Workbook properties
- Shared strings with personal data
- Worksheet properties

### PowerPoint-Specific Metadata
- Presentation comments
- Notes content with personal information
- Slide properties

## Development

### Available Scripts

- `npm run dev` - Start development server
- `npm run build` - Build for production
- `npm start` - Start production server
- `npm run lint` - Run ESLint

### Environment Variables

No environment variables are required for basic operation. For production deployment, consider:

- `NODE_ENV=production`
- File size limits (currently 50MB)
- Processing timeouts

## Deployment

The application is ready for deployment on Vercel, Netlify, or any Node.js hosting platform.

### Vercel Deployment

1. Push code to GitHub
2. Connect repository to Vercel
3. Deploy automatically on push

### Docker Deployment

A Dockerfile can be created for containerized deployment:

```dockerfile
FROM node:18-alpine
WORKDIR /app
COPY package*.json ./
RUN npm install
COPY . .
RUN npm run build
EXPOSE 3000
CMD ["npm", "start"]
```

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests if applicable
5. Submit a pull request

## License

This project is licensed under the MIT License.

## Security

For security concerns, please email security@metadataremover.com

## Support

For support and questions, please open an issue on GitHub.