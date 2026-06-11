const FileRecord = require('../models/Files');

const uploadFile = async (req, res) => {
    console.log('Upload request received');
    if (!req.file) {
        console.error('No file in request');
        return res.status(400).json({ message: 'No file uploaded' });
    }
    console.log('File uploaded:', req.file.filename, 'Size:', req.file.size);
    const fileUrl = `http://localhost:${process.env.PORT || 5001}/uploads/${req.file.filename}`;
    
    try {
        await FileRecord.create({
            filename: req.file.filename,
            filepath: fileUrl,
            mimetype: req.file.mimetype,
            size: req.file.size
        });
        res.json({ url: fileUrl });
    } catch (error) {
        console.error('Error saving file record:', error);
        res.json({ url: fileUrl });
    }
};

module.exports = {
    uploadFile
};
