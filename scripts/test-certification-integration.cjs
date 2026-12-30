// Compatibility entry point for the former MongoDB integration runner.
// The JPA runner uses isolated H2 databases and never connects to MongoDB.
const args=process.argv.slice(2);
process.argv=[process.argv[0],process.argv[1],args.includes('--ui')||args.includes('--demo')?'--demo':'--test'];
require('./run-jpa-platform.cjs');
