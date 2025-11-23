const express = require('express');
const app = express();
const cors = require('cors');
const port = process.env.PORT ||5000;
const sql = require('mssql');
const bcrypt = require('bcrypt');
const crypto = require('crypto');

const config = {
    user: 'sa',
    password: 'encriptado',
    server: 'localhost', // o el nombre del servidor/host
    database: 'pruebasmp',
    "options": {
        "encrypt": false // Disable encryption
    }
  //  options: {
  //      encrypt: true, // o false si no está en Azure
  //      trustServerCertificate: true // cambiar a true si es necesario para desarrollo local
  //  }
};

//app.use(express.urlencoded({ extended: true }));
app.use(express.json());
const corsOptions = {
    origin: 'http://localhost:3000', 
    methods: ['GET', 'POST', 'PUT', 'DELETE'], 
    credentials: true 
};
function generarTokenSHA1(datos) {
  // Crea un objeto hash usando el algoritmo 'sha1'
  const hash = crypto.createHash('sha1');
  
  // Actualiza el hash con los datos de entrada (por defecto usa UTF-8)
  hash.update(datos);
  
  // Obtiene el resultado (digest) en formato hexadecimal
  const token = hash.digest('hex');
  
  return token;
}
function generateRandomString(length = 32) {
  // Genera bytes aleatorios seguros y los convierte a una cadena hexadecimal
  return crypto.randomBytes(Math.ceil(length / 2)).toString('hex').slice(0, length);
}
async function crearTokenDB(IDUser,tempCode){
  console.log("id:"+IDUser);
      let pool = await sql.connect(config);
      let request = pool.request();
      request.input('IDUser',sql.Int,IDUser);
      request.input('tempCode',sql.VarChar(300),tempCode);
      let result = await request.execute('sprocCreateCodeUser'); 
      if(Object.keys(result).length>=1){
        return true;
      }
      return false;
}
async function validarSession(IDUser,tempCode){
      let pool = await sql.connect(config);
      let request = pool.request();
      request.input('IDUser',sql.Int,IDUser);
      request.input('tempCode',sql.VarChar(300),tempCode);
      let result = await request.execute('sprocSearchCodeUser'); 
      if(Object.keys(result).length>=1){
        return true;
      }
      return false;
}
async function sendIndicio(IDUser,tempCode,IDExpedientes,Color,Tamanyo,Peso,Ubicacion,descripcion){
  let validacion=await validarSession(IDUser,tempCode)
  if(validacion){
      let pool = await sql.connect(config);
      let request = pool.request();
      request.input('IDUser',sql.Int,IDUser);
      request.input('IDExpedientes',sql.Int,IDExpedientes);
      request.input('Descripcion',sql.VarChar(100),descripcion);
      request.input('Color',sql.VarChar(100),Color);
      request.input('Tamanyo',sql.VarChar(100),Tamanyo);
      request.input('Peso',sql.VarChar(100),Peso);
      request.input('Ubicacion',sql.VarChar(100),Ubicacion);
      let result = await request.execute('sprocInsertIndicio'); 
      if(Object.keys(result).length>=1){
        return true;
      }
      return false;
  }  

}
async function getIndicios(IDUser,tempCode,IDExpedientes){
  try {
      let validacion=await validarSession(IDUser,tempCode)
      if(validacion){
        let pool = await sql.connect(config);
        let request = pool.request();
        request.input('IDExpedientes',sql.Int,IDExpedientes);
        let result = await request.execute('sprocSearchIndicio'); 
             
        return result.recordset;
     }
  }catch (err) {
         console.error('Error al conectar o ejecutar consulta:', err);
  } finally {
          sql.close(); // Cierra la conexión cuando termine
    }
}
async function sendExpediente(IDUser,tempCode,nombreDenunciante,lugarExpedido,descripcion){
  let validacion=await validarSession(IDUser,tempCode)
  if(validacion){
      let pool = await sql.connect(config);
      let request = pool.request();
      request.input('IDUser',sql.Int,IDUser);
      request.input('Nombre',sql.VarChar(50),nombreDenunciante);
      request.input('LugarExpedicion',sql.VarChar(50),lugarExpedido);
      request.input('Descripcion',sql.VarChar(100),descripcion);
      let result = await request.execute('sprocInsertExpediente'); 
      if(Object.keys(result).length>=1){
        return true;
      }
      return false;
  }  

}
async function getExpedientes(IDUser,tempCode){
  try {
      let validacion=await validarSession(IDUser,tempCode)
      if(validacion){
        let pool = await sql.connect(config);
        let request = pool.request();
        let result = await request.execute('sprocSearchExpediente'); 
             
        return result.recordset;
     }
  }catch (err) {
         console.error('Error al conectar o ejecutar consulta:', err);
  } finally {
          sql.close(); // Cierra la conexión cuando termine
    }
}
async function ValidarUsuarioCredenciales(email,password) {
    try {
      //  let pool = await sql.connect(config);
      // await sql.connect(config); 
      console.log('¡Conectado a la base de datos!');
        let pool = await sql.connect(config);
        let request = pool.request();
        // Aquí puede ejecutar consultas, por ejemplo:
       //const result = await pool.request().query('exec sprocSearchUser '+email);
      //const result = await sql.execute('exec sprocSearchUser '+email);
     
       request.input('email',sql.VarChar(50),email);
       let result = await request.execute('sprocSearchUser'); 
       //console.log(result.recordset[0].Email);
      if(Object.keys(result.recordset).length>=1){
        console.log(result.recordset[0].password);
        const match = await bcrypt.compare(password,result.recordset[0].password);
          if(match){
           console.log("contrase;as coninciden.");
            return result.recordset[0].IDUser;
          }else{
            console.log("contrase;as no coinsiden");
           return -1;
          }

      } 
  
      //Object.keys(result.recordset).length
      // console.log(result.recordset);
       return -1;

    } catch (err) {
        console.error('Error al conectar o ejecutar consulta:', err);
    } finally {
        sql.close(); // Cierra la conexión cuando termine
    }
}

// Enable CORS middleware
app.use(cors(corsOptions));

app.get('/items', (req, res) => {
  const items = [
    { id: 1, name: 'Producto 1' },
    { id: 2, name: 'Producto 2' }
  ];
  res.json(items);
});

app.post('/login',
    async(req, res) => {
       console.log(req.body);
       const email=req.body.email;
       const password=req.body.password;
       let validation = await ValidarUsuarioCredenciales(email,password);
       let responseData={};
       if(validation!=-1){
        //crear toke de session.
        //console.log("token "+generarTokenSHA1("4343432nbbmnsdsfsfd"));
        const token=generarTokenSHA1(generateRandomString(5));
        let tempCode = await crearTokenDB(validation,token);
        console.log("tempCode db: "+tempCode);
        responseData = {
          IDUser: validation,
          tempCode: token
        };

       }else{
        responseData = {
          IDUser: -1,
          tempCode: -1
        };

       }
      // res.send(req.body);
      res.send(responseData);
    });
app.post('/expediente',
    (req, res) => {
       console.log(req.body);
       const nombreDenunciante=req.body.nombreDenunciante;
       const lugarExpedido=req.body.lugarExpedido;
       const descripcion=req.body.descripcion;
       const tempCode=req.body.tempCode;
       const IDUser=req.body.IDUser;
       sendExpediente(IDUser,tempCode,nombreDenunciante,lugarExpedido,descripcion);
       res.send(req.body);
    });
app.post('/indicio',
    (req, res) => {
       console.log(req.body);
       const color=req.body.color;
       const tamanyo=req.body.tamanyo;
       const peso=req.body.peso;
       const ubicacion=req.body.ubicacion;
       const descripcion=req.body.descripcion;
       const tempCode=req.body.tempCode;
       const IDUser=req.body.IDUser;
       const IDExpedientes=req.body.IDExpedientes;
       sendIndicio(IDUser,tempCode,IDExpedientes,color,tamanyo,peso,ubicacion,descripcion);
       res.send(req.body);
    });

app.get('/expedientes/:IDUser/:tempCode',async(req, res) => {
       const tempCode=req.params.tempCode;
       const IDUser=req.params.IDUser;
      let result= await getExpedientes(IDUser,tempCode);
      console.log(result);
  const items = [
    { id: 1, name: 'Producto 1' },
    { id: 2, name: 'Producto 2' }
  ];
  res.json(result);
});

app.get('/indicios/:IDUser/:tempCode/:IDExpedientes',async (req, res) => {
      const tempCode=req.params.tempCode;
      const IDUser=req.params.IDUser;
      const IDExpedientes=req.params.IDExpedientes;
      let result= await getIndicios(IDUser,tempCode,IDExpedientes);
      console.log(result);
  const items = [
    { id: 1, name: 'Producto 1' },
    { id: 2, name: 'Producto 2' }
  ];
  res.json(result);
});

app.listen(port, () => {
  console.log(`Servidor escuchando en el puerto ${port}`);
});