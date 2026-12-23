<?php
declare(strict_types=1);
ini_set('display_errors','0');
mysqli_report(MYSQLI_REPORT_ERROR | MYSQLI_REPORT_STRICT);
function configHG():array {
    $file=dirname(__DIR__,2).'/hguerra_privado/config.php';
    if(!is_file($file)) throw new RuntimeException('Configuración ausente');
    return require $file;
}
function dbHG():mysqli {
    $c=configHG();
    $db=new mysqli($c['host'],$c['user'],$c['pass'],$c['db'],$c['port']);
    $db->set_charset('utf8mb4');
    return $db;
}
function initialHG():array {
    $raw=file_get_contents((is_file(dirname(__DIR__,2).'/hguerra_privado/inicial.js')?dirname(__DIR__,2).'/hguerra_privado/inicial.js':dirname(__DIR__).'/contenido.js'));
    return json_decode(rtrim(substr($raw,strpos($raw,'{')),"; \n\r\t"),true,64,JSON_THROW_ON_ERROR);
}
function accountHG(mysqli $db):?array {
    try {return $db->query('SELECT * FROM hguerra_admin WHERE id=1')->fetch_assoc();}
    catch(mysqli_sql_exception $e){if($e->getCode()===1146)return null;throw $e;}
}
function installHG(mysqli $db,string $login,string $pass):void {
    $db->query("CREATE TABLE IF NOT EXISTS hguerra_admin (id TINYINT UNSIGNED PRIMARY KEY, usuario VARCHAR(64) NOT NULL, clave VARCHAR(255) NOT NULL, intentos INT NOT NULL DEFAULT 0, bloqueo BIGINT NOT NULL DEFAULT 0, sesion INT NOT NULL DEFAULT 1) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4");
    $db->query("CREATE TABLE IF NOT EXISTS hguerra_sitio (id TINYINT UNSIGNED PRIMARY KEY, contenido LONGTEXT NOT NULL, version INT NOT NULL DEFAULT 1, editado TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4");
    $db->begin_transaction();
    $hash=password_hash($pass,PASSWORD_DEFAULT);
    $q=$db->prepare('INSERT INTO hguerra_admin(id,usuario,clave) VALUES(1,?,?)');
    $q->bind_param('ss',$login,$hash);$q->execute();
    $data=json_encode(initialHG(),JSON_THROW_ON_ERROR|JSON_UNESCAPED_UNICODE);
    $q=$db->prepare('INSERT INTO hguerra_sitio(id,contenido) VALUES(1,?)');
    $q->bind_param('s',$data);$q->execute();
    $db->commit();
}
function siteHG(mysqli $db):array {
    $row=$db->query('SELECT contenido,version FROM hguerra_sitio WHERE id=1')->fetch_assoc();
    if(!$row) throw new RuntimeException('Sin datos');
    return [json_decode($row['contenido'],true,64,JSON_THROW_ON_ERROR),(int)$row['version']];
}
function saveHG(mysqli $db,array $data,int $ver):void {
    $json=json_encode($data,JSON_THROW_ON_ERROR|JSON_UNESCAPED_UNICODE);
    $q=$db->prepare('UPDATE hguerra_sitio SET contenido=?,version=version+1 WHERE id=1 AND version=?');
    $q->bind_param('si',$json,$ver);$q->execute();
    if(!$q->affected_rows)throw new DomainException('Otra sesión guardó cambios. Actualizá la página antes de continuar.');
}
