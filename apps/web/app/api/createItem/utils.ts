import fs from 'fs';

import formidable from 'formidable';
import { NextApiRequest } from 'next';

export const parseForm = (req: NextApiRequest): Promise<{ fields: formidable.Fields, files: formidable.Files }> => {
    const form = formidable({});
    return new Promise((resolve, reject) => {
      form.parse(req, (err, fields, files) => {
        if (err) {
          reject(err);
        } else {
          resolve({ fields, files });
        }
      });
    });
  };
  
  export const appendFieldsToFormData = (fields: formidable.Fields, formData: FormData) => {
    for (const key in fields) {
      if (Object.prototype.hasOwnProperty.call(fields, key)) {
        const value = fields[key];
        if (Array.isArray(value)) {
          value.forEach((v) => formData.append(key, v));
        } else {
          formData.append(key, value || '');
        }
      }
    }
  };
  
  export const appendFilesToFormData = (files: formidable.Files, formData: FormData) => {
    for (const key in files) {
      
      if (Object.prototype.hasOwnProperty.call(files, key)) {
        const file = files[key]?.[0];
        if (file) {
          const fileContent = fs.readFileSync(file.filepath);
          const blob = new Blob([fileContent]);
          formData.append(key, blob);
        }
      }
    }
  };