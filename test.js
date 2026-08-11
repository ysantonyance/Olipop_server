const admin = require('firebase-admin');

console.log('admin:', typeof admin);
console.log('admin.credential:', typeof admin.credential);
console.log('admin.credential.cert:', typeof admin.credential?.cert);
console.log('All good!');