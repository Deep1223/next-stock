const fs = require('fs');
const path = require('path');

// Copy extension files to build directory
const copyFile = (src, dest) => {
    try {
        fs.copyFileSync(src, dest);
        console.log(`Copied ${src} to ${dest}`);
    } catch (error) {
        console.error(`Error copying ${src}:`, error);
    }
};

// Copy background script
copyFile(
    path.join(__dirname, '../src/background/background.js'),
    path.join(__dirname, '../build/background.js')
);

// Copy content script
copyFile(
    path.join(__dirname, '../src/content/contentScript.js'),
    path.join(__dirname, '../build/content-script.js')
);

console.log('Extension files copied successfully!');
