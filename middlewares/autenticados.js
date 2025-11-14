'use strict'

var jwt = require('jwt-simple');
var moment = require('moment');
var secreto = 'Scha1947lau-token-secret-Tat00in3';


exports.autenticado = function (req, res, next){
    //Comprobar si llega Authorization 
    if (!req.headers.authorization){
        return res.status(403).send({
            status: "400",
            error: "La petición no tiene la cabecera de Authorization"
        });
    }
    //Limpiar el token y quitar comillas
    var token = req.headers.authorization.replace(/['"]+/g, '');
    try{
        ////Decodificar el token
        var payload = jwt.decode(token, secreto);
        //Comprobar si el token ha expirado
        if (payload.exp <= moment().unix()){
            return res.status(404).send({
                message: "el token ha expirado"
            });
        }
    }catch(excepcion){
        return res.status(404).send({
            message: "el token no es valido"
        });
    }
    //Adjuntar usuario identificado a la request
    req.user = payload;
    //Pasar al siguiente metodo (NEXT)
    console.log("Estas pasando por el middleware");
    next();
}

require("dotenv").config();

exports.verificarApiKey = function verificarApiKey(req, res, next) {
  const apiKeyCliente = req.headers["x-api-key"];

  if (!apiKeyCliente) {
    return res.status(401).json({ error: "API Key requerida" });
  }

  if (apiKeyCliente !== process.env.API_KEY_SECRETA) {
    return res.status(403).json({ error: "API Key inválida" });
  }

  next();
}

// Middleware para permitir solo la IP 172.26.0.110
exports.verificarIP = function verificarIP(req, res, next) {
    const ip = req.headers['x-forwarded-for']?.split(',')[0] || req.socket.remoteAddress;
    const ipLimpia = ip.replace('::ffff:', '');
    
    if (ipLimpia == '172.26.100.96') {
        console.warn(`⛔ Acceso denegado a IP no autorizada: ${ipLimpia}`);
        return res.status(403).json({
            estado: 'error',
            mensaje: 'Acceso denegado. Su IP no está autorizada.',
            ip_detectada: ipLimpia
        });
    }else{
        next();
    }
}

;