const fs = require('fs');
const path = require('path');
const { google } = require('googleapis');

/**
 * Google Drive File Uploader
 *
 * This script uploads a file to Google Drive using OAuth2 authentication.
 *
 * Setup Instructions:
 * 1. Go to https://console.cloud.google.com/
 * 2. Create a new project (or select existing)
 * 3. Enable the Google Drive API:
 *    - Go to "APIs & Services" > "Library"
 *    - Search for "Google Drive API" and enable it
 * 4. Create OAuth2 credentials:
 *    - Go to "APIs & Services" > "Credentials"
 *    - Click "Create Credentials" > "OAuth client ID"
 *    - Choose "Desktop app" as application type
 *    - Download the JSON file and save as 'credentials.json' in this directory
 * 5. Install dependencies: npm install googleapis
 * 6. First run will open browser for authentication
 */

class GoogleDriveUploader {
  constructor(credentialsPath = './credentials.json', tokenPath = './token.json') {
    this.credentialsPath = credentialsPath;
    this.tokenPath = tokenPath;
    this.auth = null;
  }

  /**
   * Load or request authorization to call Google Drive API
   */
  async authorize() {
    // Load client secrets from credentials.json
    const credentials = JSON.parse(fs.readFileSync(this.credentialsPath));
    const { client_secret, client_id, redirect_uris } = credentials.installed || credentials.web;

    const oAuth2Client = new google.auth.OAuth2(
      client_id,
      client_secret,
      redirect_uris[0]
    );

    // Check if we have previously stored a token
    if (fs.existsSync(this.tokenPath)) {
      const token = JSON.parse(fs.readFileSync(this.tokenPath));
      oAuth2Client.setCredentials(token);
      this.auth = oAuth2Client;
      return oAuth2Client;
    }

    // If no token exists, get new one
    return await this.getAccessToken(oAuth2Client);
  }

  /**
   * Get and store new access token after prompting for user authorization
   */
  async getAccessToken(oAuth2Client) {
    const authUrl = oAuth2Client.generateAuthUrl({
      access_type: 'offline',
      scope: ['https://www.googleapis.com/auth/drive.file'],
    });

    console.log('Authorize this app by visiting this URL:', authUrl);
    console.log('\nAfter authorization, you will get a code.');
    console.log('Run this script with the code as argument: node uploadToGoogleDrive.js --code YOUR_CODE\n');

    // Check if code was provided as argument
    const codeArg = process.argv.find(arg => arg.startsWith('--code='));
    if (!codeArg) {
      throw new Error('Please provide authorization code using --code=YOUR_CODE');
    }

    const code = codeArg.split('=')[1];
    const { tokens } = await oAuth2Client.getToken(code);
    oAuth2Client.setCredentials(tokens);

    // Store the token for future use
    fs.writeFileSync(this.tokenPath, JSON.stringify(tokens));
    console.log('Token stored to', this.tokenPath);

    this.auth = oAuth2Client;
    return oAuth2Client;
  }

  /**
   * Upload a file to Google Drive
   * @param {string} filePath - Path to the file to upload
   * @param {string} fileName - Name for the file in Google Drive (optional)
   * @param {string} folderId - Google Drive folder ID to upload to (optional)
   * @param {string} mimeType - MIME type of the file (optional, auto-detected if not provided)
   */
  async uploadFile(filePath, fileName = null, folderId = null, mimeType = null) {
    if (!this.auth) {
      await this.authorize();
    }

    const drive = google.drive({ version: 'v3', auth: this.auth });

    // Get file name if not provided
    const finalFileName = fileName || path.basename(filePath);

    // Prepare file metadata
    const fileMetadata = {
      name: finalFileName,
    };

    // If folder ID is provided, set the parent folder
    if (folderId) {
      fileMetadata.parents = [folderId];
    }

    // Prepare media
    const media = {
      mimeType: mimeType || this.getMimeType(filePath),
      body: fs.createReadStream(filePath),
    };

    try {
      console.log(`Uploading ${finalFileName} to Google Drive...`);

      const response = await drive.files.create({
        requestBody: fileMetadata,
        media: media,
        fields: 'id, name, webViewLink, mimeType, size',
      });

      console.log('\n✓ File uploaded successfully!');
      console.log('File ID:', response.data.id);
      console.log('File Name:', response.data.name);
      console.log('File Link:', response.data.webViewLink);
      console.log('File Size:', this.formatBytes(response.data.size));

      return response.data;
    } catch (error) {
      console.error('Error uploading file:', error.message);
      throw error;
    }
  }

  /**
   * Get MIME type based on file extension
   */
  getMimeType(filePath) {
    const ext = path.extname(filePath).toLowerCase();
    const mimeTypes = {
      '.txt': 'text/plain',
      '.pdf': 'application/pdf',
      '.doc': 'application/msword',
      '.docx': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      '.xls': 'application/vnd.ms-excel',
      '.xlsx': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      '.png': 'image/png',
      '.jpg': 'image/jpeg',
      '.jpeg': 'image/jpeg',
      '.gif': 'image/gif',
      '.zip': 'application/zip',
      '.json': 'application/json',
      '.js': 'application/javascript',
      '.csv': 'text/csv',
    };
    return mimeTypes[ext] || 'application/octet-stream';
  }

  /**
   * Format bytes to human readable format
   */
  formatBytes(bytes) {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return Math.round(bytes / Math.pow(k, i) * 100) / 100 + ' ' + sizes[i];
  }
}

// Main execution
async function main() {
  const args = process.argv.slice(2);

  // Check if this is an authorization flow
  if (args.some(arg => arg.startsWith('--code='))) {
    const uploader = new GoogleDriveUploader();
    await uploader.authorize();
    console.log('\n✓ Authorization complete! You can now upload files.');
    console.log('\nExample: node uploadToGoogleDrive.js --file=./myfile.txt');
    return;
  }

  // Check if user wants to start authorization (or no token exists)
  if (args.includes('--auth') || !fs.existsSync('./token.json')) {
    const uploader = new GoogleDriveUploader();

    // Check if credentials exist
    if (!fs.existsSync('./credentials.json')) {
      console.error('\n❌ Error: credentials.json not found!');
      console.log('\n📋 To get credentials.json:');
      console.log('1. Go to https://console.cloud.google.com/');
      console.log('2. Create a project or select existing one');
      console.log('3. Enable Google Drive API');
      console.log('4. Create OAuth2 credentials (Desktop app)');
      console.log('5. Download and save as credentials.json in this directory');
      console.log('\nSee GOOGLE_DRIVE_SETUP.md for detailed instructions.\n');
      return;
    }

    try {
      await uploader.authorize();
      console.log('\n✓ Authorization complete! You can now upload files.');
      console.log('\nExample: node uploadToGoogleDrive.js --file=./myfile.txt');
    } catch (error) {
      // Error already displayed in authorize method
    }
    return;
  }

  // Parse arguments
  const fileArg = args.find(arg => arg.startsWith('--file='));
  const folderArg = args.find(arg => arg.startsWith('--folder='));
  const nameArg = args.find(arg => arg.startsWith('--name='));

  if (!fileArg) {
    console.log('\n📤 Google Drive Uploader\n');
    console.log('Usage:');
    console.log('  First time setup (get authorization):');
    console.log('    node uploadToGoogleDrive.js --auth');
    console.log('');
    console.log('  Upload a file:');
    console.log('    node uploadToGoogleDrive.js --file=./path/to/file.txt');
    console.log('    node uploadToGoogleDrive.js --file=./file.txt --name=CustomName.txt');
    console.log('    node uploadToGoogleDrive.js --file=./file.txt --folder=FOLDER_ID');
    console.log('');

    // Check status
    if (!fs.existsSync('./credentials.json')) {
      console.log('⚠️  Status: Missing credentials.json - See GOOGLE_DRIVE_SETUP.md');
    } else if (!fs.existsSync('./token.json')) {
      console.log('⚠️  Status: Not authorized - Run with --auth to authorize');
    } else {
      console.log('✓ Status: Ready to upload files!');
    }
    console.log('');
    return;
  }

  const filePath = fileArg.split('=')[1];
  const folderId = folderArg ? folderArg.split('=')[1] : null;
  const fileName = nameArg ? nameArg.split('=')[1] : null;

  // Check if file exists
  if (!fs.existsSync(filePath)) {
    console.error(`\n❌ Error: File not found: ${filePath}\n`);
    return;
  }

  const uploader = new GoogleDriveUploader();
  await uploader.uploadFile(filePath, fileName, folderId);
}

// Export for use as a module
module.exports = GoogleDriveUploader;

// Run if called directly
if (require.main === module) {
  main().catch(console.error);
}
