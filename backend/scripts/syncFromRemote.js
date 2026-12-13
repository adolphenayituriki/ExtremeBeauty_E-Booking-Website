const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });
const { MongoClient } = require('mongodb');

const DEFAULT_LOCAL_URI = 'mongodb://127.0.0.1:27017/extreme_beauty';
const BATCH_SIZE = 500;
const SKIP_INDEXES = new Set(['referralCode_1']);

const FRESH = process.argv.includes('--fresh');

function describe(uri) {
  const authority = uri.replace(/^mongodb(?:\+srv)?:\/\//i, '');
  const afterAt = authority.includes('@')
    ? authority.slice(authority.lastIndexOf('@') + 1)
    : authority;
  const [hostSection, ...pathParts] = afterAt.split('/');
  return {
    host: hostSection.split(',')[0] || 'unknown',
    name: (pathParts.join('/').split('?')[0] || '').trim() || 'default',
  };
}

async function copyCollection(remoteDb, localDb, name) {
  const docs = await remoteDb.collection(name).find({}).toArray();

  if (FRESH) {
    await localDb.collection(name).deleteMany({});
  }

  for (let i = 0; i < docs.length; i += BATCH_SIZE) {
    const batch = docs.slice(i, i + BATCH_SIZE);
    const ops = batch.map((doc) => ({
      replaceOne: { filter: { _id: doc._id }, replacement: doc, upsert: true },
    }));
    await localDb.collection(name).bulkWrite(ops, { ordered: false });
  }

  let indexCount = 0;
  try {
    const indexes = await remoteDb.collection(name).indexes();
    for (const index of indexes) {
      if (index.name === '_id_' || SKIP_INDEXES.has(index.name)) continue;
      const options = { name: index.name };
      if (index.unique) options.unique = true;
      if (index.sparse) options.sparse = true;
      if (index.expireAfterSeconds !== undefined) options.expireAfterSeconds = index.expireAfterSeconds;
      try {
        await localDb.collection(name).createIndex(index.key, options);
        indexCount += 1;
      } catch (error) {
        console.warn(`  ! ${name}: could not create index ${index.name} (${error.message})`);
      }
    }
  } catch (error) {
    console.warn(`  ! ${name}: could not read indexes (${error.message})`);
  }

  return { docs: docs.length, indexes: indexCount };
}

async function main() {
  const remoteUri = (process.env.MONGODB_URI || '').trim();
  const localUri = (process.env.MONGODB_LOCAL_URI || '').trim() || DEFAULT_LOCAL_URI;

  if (!remoteUri) {
    console.error('MONGODB_URI is not set in backend/.env');
    process.exit(1);
  }

  const remoteInfo = describe(remoteUri);
  const localInfo = describe(localUri);

  if (remoteInfo.name === localInfo.name && remoteInfo.host === localInfo.host) {
    console.error('MONGODB_URI and MONGODB_LOCAL_URI point to the same database. Aborting.');
    process.exit(1);
  }

  console.log(`Copying from remote: ${remoteInfo.name} @ ${remoteInfo.host}`);
  console.log(`               to local: ${localInfo.name} @ ${localInfo.host}`);
  console.log(FRESH ? 'Mode: fresh (local collections are emptied before copying)\n' : 'Mode: upsert (existing local documents are kept)\n');

  const remoteClient = await MongoClient.connect(remoteUri, { serverSelectionTimeoutMS: 10000 });
  const localClient = await MongoClient.connect(localUri, { serverSelectionTimeoutMS: 5000 });

  try {
    const remoteDb = remoteClient.db();
    const localDb = localClient.db();

    const names = (await remoteDb.listCollections({}, { nameOnly: true }).toArray())
      .map((collection) => collection.name)
      .sort();

    let totalDocs = 0;
    for (const name of names) {
      const result = await copyCollection(remoteDb, localDb, name);
      totalDocs += result.docs;
      console.log(`${name}: ${result.docs} documents, ${result.indexes} indexes`);
    }

    const admins = await localDb.collection('admins').find({}, { projection: { email: 1, name: 1, role: 1, password: 1 } }).toArray();
    console.log(`\nLocal admins: ${admins.length}`);
    for (const admin of admins) {
      const remoteAdmin = await remoteDb.collection('admins').findOne({ _id: admin._id });
      const samePassword = remoteAdmin && remoteAdmin.password === admin.password;
      console.log(`  - ${admin.name} <${admin.email}> (${admin.role}) password hash matches remote: ${samePassword ? 'yes' : 'no'}`);
    }

    console.log(`\nDone. Copied ${totalDocs} documents across ${names.length} collections.`);
    if (SKIP_INDEXES.size) {
      const skipped = [...SKIP_INDEXES].join(', ');
      console.log(`Skipped known-stale index(es): ${skipped}`);
    }
  } finally {
    await remoteClient.close();
    await localClient.close();
  }
}

main().catch((error) => {
  console.error('Sync failed:', error.message);
  process.exit(1);
});
