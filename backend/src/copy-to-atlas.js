// Copies the shop from the MongoDB on this computer to the address in MONGODB_URI.
// It only adds what is missing there. Nothing is changed or deleted on either side.
import mongoose from 'mongoose';
import './config/dns.js';
import { env } from './config/env.js';

const LOCAL = process.env.LOCAL_MONGODB_URI || 'mongodb://127.0.0.1:27017/dulora';
const COLLECTIONS = ['users', 'images', 'products', 'orders'];

const stop = (message) => { throw new Error(message); };
const open = (uri) => mongoose.createConnection(uri, { serverSelectionTimeoutMS: 15000 }).asPromise();

function explain(error) {
  const text = error.message.replace(/\/\/[^@/]*@/g, '//');
  if (/auth/i.test(text)) return 'Atlas did not accept the username or password. Use the database user (Database Access), not your Atlas login.';
  if (/ENOTFOUND|querySrv|EREFUSED/i.test(text)) return 'The cluster address was not found. Copy it again from Atlas: Connect > Drivers.';
  if (/whitelist|selection|timed out|ssl|tls/i.test(text)) return 'Atlas could not be reached. In Atlas, open Network Access and add your current IP address.';
  return text;
}

let from;
let to;
try {
  if (env.mongoUri === LOCAL) stop('MONGODB_URI is still the local address. Put your Atlas address in backend/.env first.');
  if (/[<>]/.test(env.mongoUri)) stop('Replace <db_password> in MONGODB_URI with the real password, without the < and > signs.');
  if (!/^mongodb(\+srv)?:\/\/[^/]+\/[^/?]+/.test(env.mongoUri)) stop('Add the database name to MONGODB_URI: .../dulora right after .mongodb.net');

  from = await open(LOCAL);
  to = await open(env.mongoUri);
  console.log(`Connected. Copying to the database "${to.name}".`);

  const work = [];
  for (const name of COLLECTIONS) {
    const docs = await from.collection(name).find().toArray();
    const there = await to.collection(name).find({}, { projection: { _id: 1 } }).toArray();
    const ours = new Set(docs.map((d) => String(d._id)));
    if (there.some((d) => !ours.has(String(d._id)))) {
      stop(`"${to.name}" already has other ${name}, so nothing was copied. Use a new database name, like /dulora, in MONGODB_URI.`);
    }
    const have = new Set(there.map((d) => String(d._id)));
    work.push([name, docs.filter((d) => !have.has(String(d._id))), docs.length]);
  }
  for (const [name, missing, total] of work) {
    // One at a time, because photos are large.
    for (const doc of missing) await to.collection(name).insertOne(doc);
    console.log(`${name}: ${missing.length} copied, ${total} in total`);
  }
  console.log('Done. Restart the backend to use it.');
} catch (error) {
  console.error(explain(error));
  process.exitCode = 1;
} finally {
  await from?.close();
  await to?.close();
}
